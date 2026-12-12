
import express from "express";
import cors from "cors";
import pool from "./db.js";

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);
app.use(express.json());

/* Prevent public database modifications.
   Local development remains unchanged. */
app.use((req, res, next) => {
  if (
    process.env.NODE_ENV === "production" &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method)
  ) {
    return res.status(403).json({
      message: "Database changes are disabled in demo mode."
    });
  }

  next();
});


// API home
app.get("/", (req, res) => {
  res.json({
    message: "PPM Quality Management API is running"
  });
});

// Database connection test
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "success",
      message: "Successfully connected to Supabase"
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed"
    });
  }
});

// Dashboard data
app.get("/api/dashboard", async (req, res) => {
  try {
    const result = await pool.query(`
      WITH latest_inspections AS (
        SELECT DISTINCT ON (oa.production_item_id)
          oa.production_item_id,
          ins.inspection_id,
          ins.result,
          ins.inspection_time
        FROM ppm.inspection ins
        JOIN ppm.operation_activity oa
          ON ins.activity_id = oa.activity_id
        JOIN ppm.routing_step rs
          ON oa.routing_step_id = rs.routing_step_id
        WHERE rs.requires_inspection = true
          AND rs.sequence_no = (
            SELECT MAX(rs2.sequence_no)
            FROM ppm.routing_step rs2
            WHERE rs2.routing_id = rs.routing_id
              AND rs2.requires_inspection = true
          )
        ORDER BY
          oa.production_item_id,
          ins.inspection_time DESC,
          ins.inspection_id DESC
      )
      SELECT
        COUNT(*)::int AS total_units,

        COUNT(*) FILTER (
          WHERE li.result IS NULL
        )::int AS awaiting_inspection,

        COUNT(*) FILTER (
          WHERE li.result = 'Pass'
        )::int AS passed_inspection,

        COUNT(*) FILTER (
          WHERE li.result = 'Fail'
        )::int AS failed_inspection,

        COUNT(*) FILTER (
          WHERE li.result = 'Fail'
          AND EXISTS (
            SELECT 1
            FROM ppm.rework_authorization ra
            WHERE ra.inspection_id = li.inspection_id
          )
        )::int AS authorized_for_rework

      FROM ppm.production_item pi
      LEFT JOIN latest_inspections li
        ON pi.production_item_id = li.production_item_id
      WHERE pi.production_order_id BETWEEN 201 AND 205;
    `);

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      message: "Failed to retrieve dashboard data"
    });
  }
});

// Production Orders API
app.get("/api/orders", async (req, res) => {
  try {
    const result = await pool.query(`
      WITH latest_inspections AS (
        SELECT DISTINCT ON (oa.production_item_id)
          oa.production_item_id,
          ins.result
        FROM ppm.inspection ins
        JOIN ppm.operation_activity oa
          ON ins.activity_id = oa.activity_id
        JOIN ppm.routing_step rs
          ON oa.routing_step_id = rs.routing_step_id
        WHERE rs.requires_inspection = true
          AND rs.sequence_no = (
            SELECT MAX(rs2.sequence_no)
            FROM ppm.routing_step rs2
            WHERE rs2.routing_id = rs.routing_id
              AND rs2.requires_inspection = true
          )
        ORDER BY
          oa.production_item_id,
          ins.inspection_time DESC,
          ins.inspection_id DESC
      )

      SELECT
        po.production_order_id,
        i.item_code,
        i.item_name,
        r.revision_no,
        po.quantity_planned,
        po.release_date,
        po.order_status,

        COUNT(pi.production_item_id)::int
          AS total_units,

        COUNT(pi.production_item_id) FILTER (
          WHERE li.result = 'Pass'
        )::int AS passed_units,

        COUNT(pi.production_item_id) FILTER (
          WHERE li.result = 'Fail'
        )::int AS failed_units,

        COUNT(pi.production_item_id) FILTER (
          WHERE li.result IS NULL
        )::int AS awaiting_inspection

      FROM ppm.production_order po

      JOIN ppm.routing r
        ON po.routing_id = r.routing_id

      JOIN ppm.item i
        ON r.item_id = i.item_id

      LEFT JOIN ppm.production_item pi
        ON po.production_order_id =
           pi.production_order_id

      LEFT JOIN latest_inspections li
        ON pi.production_item_id =
           li.production_item_id

      WHERE po.production_order_id
        BETWEEN 201 AND 205

      GROUP BY
        po.production_order_id,
        i.item_code,
        i.item_name,
        r.revision_no,
        po.quantity_planned,
        po.release_date,
        po.order_status

      ORDER BY po.production_order_id;
    `);

    res.json(result.rows);

  } catch (error) {
    console.error(
      "Production orders error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to retrieve production orders"
    });
  }
});

// Final Inspection API
app.get("/api/inspection/options", async (req, res) => {
  try {
    // Retrieve units eligible for initial final inspection
    const units = await pool.query(`
      SELECT
        pi.production_item_id,
        pi.barcode,
        po.production_order_id,
        i.item_code,
        i.item_name,
        rs.routing_step_id

      FROM ppm.production_item pi

      JOIN ppm.production_order po
        ON pi.production_order_id =
           po.production_order_id

      JOIN ppm.routing r
        ON po.routing_id = r.routing_id

      JOIN ppm.item i
        ON r.item_id = i.item_id

      JOIN ppm.routing_step rs
        ON r.routing_id = rs.routing_id

      JOIN ppm.operation op
        ON rs.operation_id = op.operation_id

      WHERE po.production_order_id
        BETWEEN 201 AND 205

        AND po.order_status = 'Released'

        AND op.operation_name = 'Final Inspection'

        AND rs.requires_inspection = true

        AND NOT EXISTS (
          SELECT 1
          FROM ppm.operation_activity oa
          WHERE oa.production_item_id =
                pi.production_item_id
            AND oa.routing_step_id =
                rs.routing_step_id
        )

        AND NOT EXISTS (
          SELECT 1
          FROM ppm.routing_step previous_step
          WHERE previous_step.routing_id =
                rs.routing_id
            AND previous_step.sequence_no <
                rs.sequence_no

            AND NOT EXISTS (
              SELECT 1
              FROM ppm.operation_activity oa
              WHERE oa.production_item_id =
                    pi.production_item_id
                AND oa.routing_step_id =
                    previous_step.routing_step_id
                AND oa.activity_status = 'Completed'
                AND oa.end_time IS NOT NULL
            )
        )

      ORDER BY
        po.production_order_id,
        pi.barcode;
    `);

    // Retrieve quality inspectors
    const inspectors = await pool.query(`
      SELECT
        employee_id,
        employee_name,
        role
      FROM ppm.employee
      WHERE role = 'Inspector'
      ORDER BY employee_name;
    `);

    // Retrieve available defect codes
    const defects = await pool.query(`
      SELECT
        defect_code,
        description,
        category,
        severity
      FROM ppm.defect_code
      ORDER BY defect_code;
    `);

    res.json({
      units: units.rows,
      inspectors: inspectors.rows,
      defects: defects.rows
    });

  } catch (error) {
    console.error(
      "Inspection options error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to retrieve inspection options"
    });
  }
});

// Submit Final Inspection
app.post("/api/inspection", async (req, res) => {
  const {
    production_item_id,
    inspector_id,
    result,
    defect_codes = []
  } = req.body || {};

  // Validate required fields
  const validId = (id) =>
    /^[1-9]\d{0,17}$/.test(String(id));

  if (
    !validId(production_item_id) ||
    !validId(inspector_id)
  ) {
    return res.status(400).json({
      message: "Production unit and inspector are required"
    });
  }

  // Validate inspection result
  if (!["Pass", "Fail"].includes(result)) {
    return res.status(400).json({
      message: "Inspection result must be Pass or Fail"
    });
  }

  // Validate defect codes
  if (
    !Array.isArray(defect_codes) ||
    !defect_codes.every(
      (code) => typeof code === "string"
    )
  ) {
    return res.status(400).json({
      message: "Invalid defect codes"
    });
  }

  const uniqueDefects = [...new Set(defect_codes)];

  if (result === "Fail" && uniqueDefects.length === 0) {
    return res.status(400).json({
      message: "Select at least one defect for a failed inspection"
    });
  }

  if (result === "Pass" && uniqueDefects.length > 0) {
    return res.status(400).json({
      message: "Passing inspections cannot contain defect codes"
    });
  }

  let client;

  try {
    client = await pool.connect();

    // Start database transaction
    await client.query("BEGIN");

    // Lock the production unit to prevent duplicate submissions
    const lockedUnit = await client.query(`
      SELECT production_item_id
      FROM ppm.production_item
      WHERE production_item_id = $1
        AND production_order_id BETWEEN 201 AND 205
      FOR UPDATE;
    `, [production_item_id]);

    if (lockedUnit.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Production unit not found"
      });
    }

    // Verify production unit eligibility
    const unit = await client.query(`
      SELECT
        pi.production_item_id,
        pi.barcode,
        rs.routing_step_id

      FROM ppm.production_item pi

      JOIN ppm.production_order po
        ON pi.production_order_id =
           po.production_order_id

      JOIN ppm.routing_step rs
        ON po.routing_id = rs.routing_id

      JOIN ppm.operation op
        ON rs.operation_id = op.operation_id

      WHERE pi.production_item_id = $1

        AND po.production_order_id
          BETWEEN 201 AND 205

        AND po.order_status = 'Released'

        AND op.operation_name = 'Final Inspection'

        AND rs.requires_inspection = true

        AND NOT EXISTS (
          SELECT 1
          FROM ppm.operation_activity oa
          WHERE oa.production_item_id =
                pi.production_item_id
            AND oa.routing_step_id =
                rs.routing_step_id
        )

        AND NOT EXISTS (
          SELECT 1
          FROM ppm.routing_step previous_step
          WHERE previous_step.routing_id =
                rs.routing_id
            AND previous_step.sequence_no <
                rs.sequence_no

            AND NOT EXISTS (
              SELECT 1
              FROM ppm.operation_activity oa
              WHERE oa.production_item_id =
                    pi.production_item_id
                AND oa.routing_step_id =
                    previous_step.routing_step_id
                AND oa.activity_status = 'Completed'
                AND oa.end_time IS NOT NULL
            )
        );
    `, [production_item_id]);

    if (unit.rowCount !== 1) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        message: "Production unit is not eligible for initial final inspection"
      });
    }

    // Verify inspector
    const inspector = await client.query(`
      SELECT employee_id
      FROM ppm.employee
      WHERE employee_id = $1
        AND role = 'Inspector';
    `, [inspector_id]);

    if (inspector.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Invalid quality inspector"
      });
    }

    // Verify defect codes exist
    if (uniqueDefects.length > 0) {
      const defects = await client.query(`
        SELECT defect_code
        FROM ppm.defect_code
        WHERE defect_code = ANY($1::varchar[]);
      `, [uniqueDefects]);

      if (defects.rowCount !== uniqueDefects.length) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message: "One or more defect codes are invalid"
        });
      }
    }

    const selectedUnit = unit.rows[0];

    // Create final inspection activity
    const activity = await client.query(`
      INSERT INTO ppm.operation_activity (
        production_item_id,
        routing_step_id,
        employee_id,
        attempt_no,
        start_time,
        end_time,
        activity_status
      )
      VALUES (
        $1, $2, $3, 1, NOW(), NOW(), 'Completed'
      )
      RETURNING activity_id;
    `, [
      production_item_id,
      selectedUnit.routing_step_id,
      inspector_id
    ]);

    const activityId = activity.rows[0].activity_id;

    // Create inspection record
    const inspection = await client.query(`
      INSERT INTO ppm.inspection (
        activity_id,
        inspector_id,
        inspection_time,
        result
      )
      VALUES ($1, $2, NOW(), $3)
      RETURNING inspection_id, inspection_time;
    `, [
      activityId,
      inspector_id,
      result
    ]);

    const inspectionId =
      inspection.rows[0].inspection_id;

    // Record defects for failed inspections
    for (const defectCode of uniqueDefects) {
      await client.query(`
        INSERT INTO ppm.inspection_defect (
          inspection_id,
          defect_code
        )
        VALUES ($1, $2);
      `, [
        inspectionId,
        defectCode
      ]);
    }

    // Save all records
    await client.query("COMMIT");

    res.status(201).json({
      message: "Inspection recorded successfully",
      inspection_id: inspectionId,
      activity_id: activityId,
      barcode: selectedUnit.barcode,
      result,
      defect_codes: uniqueDefects,
      inspection_time:
        inspection.rows[0].inspection_time
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error(
      "Inspection submission error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to record inspection"
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});

// Ready for Shipping API
app.get("/api/shipping/ready", async (req, res) => {
  try {
    const readyUnits = await pool.query(`
      WITH latest_inspections AS (
        SELECT DISTINCT ON (
          oa.production_item_id
        )
          oa.production_item_id,
          ins.inspection_id,
          ins.result,
          ins.inspection_time,
          ins.inspector_id,
          oa.attempt_no

        FROM ppm.inspection ins

        JOIN ppm.operation_activity oa
          ON ins.activity_id = oa.activity_id

        JOIN ppm.routing_step rs
          ON oa.routing_step_id =
             rs.routing_step_id

        JOIN ppm.operation op
          ON rs.operation_id = op.operation_id

        JOIN ppm.production_item pi
          ON oa.production_item_id =
             pi.production_item_id

        JOIN ppm.production_order po
          ON pi.production_order_id =
             po.production_order_id

        WHERE op.operation_name = 'Final Inspection'

          AND rs.requires_inspection = true

          AND rs.routing_id = po.routing_id

          AND po.production_order_id
              BETWEEN 201 AND 205

        ORDER BY
          oa.production_item_id,
          oa.attempt_no DESC,
          ins.inspection_time DESC,
          ins.inspection_id DESC
      )

      SELECT
        pi.production_item_id,
        pi.barcode,
        po.production_order_id,
        i.item_code,
        i.item_name,
        r.revision_no,
        li.inspection_id,
        li.result,
        li.inspection_time,
        li.attempt_no,
        e.employee_name AS inspector_name

      FROM latest_inspections li

      JOIN ppm.production_item pi
        ON li.production_item_id =
           pi.production_item_id

      JOIN ppm.production_order po
        ON pi.production_order_id =
           po.production_order_id

      JOIN ppm.routing r
        ON po.routing_id = r.routing_id

      JOIN ppm.item i
        ON r.item_id = i.item_id

      JOIN ppm.employee e
        ON li.inspector_id = e.employee_id

      WHERE li.result = 'Pass'

        AND NOT EXISTS (
          SELECT 1
          FROM ppm.operation_activity newer_activity

          JOIN ppm.routing_step newer_step
            ON newer_activity.routing_step_id =
               newer_step.routing_step_id

          JOIN ppm.operation newer_operation
            ON newer_step.operation_id =
               newer_operation.operation_id

          WHERE newer_activity.production_item_id =
                pi.production_item_id

            AND newer_operation.operation_name =
                'Final Inspection'

            AND newer_activity.attempt_no >
                li.attempt_no
        )

      ORDER BY
        po.production_order_id,
        pi.barcode;
    `);

    res.json(readyUnits.rows);

  } catch (error) {
    console.error(
      "Ready for shipping error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to retrieve quality-cleared units"
    });
  }
});

// Customer Returns Options API
app.get("/api/returns/options", async (req, res) => {
  try {

    // Retrieve sales orders associated with Group 4
    const salesOrders = await pool.query(`
      SELECT DISTINCT
        so.sales_order_id,
        so.customer_name,
        so.order_date,
        so.order_status

      FROM ppm.sales_order so

      JOIN ppm.sales_order_line sol
        ON so.sales_order_id =
           sol.sales_order_id

      JOIN ppm.production_allocation pa
        ON sol.sales_order_line_id =
           pa.sales_order_line_id

      WHERE pa.production_order_id
        BETWEEN 201 AND 205

      ORDER BY so.sales_order_id;
    `);

    // Retrieve candidate production units
    const units = await pool.query(`
      SELECT DISTINCT
        so.sales_order_id,
        so.customer_name,
        pi.production_item_id,
        pi.barcode,
        po.production_order_id,
        i.item_code,
        i.item_name,
        r.revision_no

      FROM ppm.sales_order so

      JOIN ppm.sales_order_line sol
        ON so.sales_order_id =
           sol.sales_order_id

      JOIN ppm.production_allocation pa
        ON sol.sales_order_line_id =
           pa.sales_order_line_id

      JOIN ppm.production_order po
        ON pa.production_order_id =
           po.production_order_id

      JOIN ppm.production_item pi
        ON po.production_order_id =
           pi.production_order_id

      JOIN ppm.routing r
        ON po.routing_id = r.routing_id

      JOIN ppm.item i
        ON r.item_id = i.item_id

      WHERE po.production_order_id
        BETWEEN 201 AND 205

        AND sol.item_id = i.item_id

      ORDER BY
        so.sales_order_id,
        pi.barcode;
    `);

    // Retrieve quality inspectors
    const inspectors = await pool.query(`
      SELECT
        employee_id,
        employee_name,
        role

      FROM ppm.employee

      WHERE role = 'Inspector'

      ORDER BY employee_name;
    `);

    // Return all available form options
    res.json({
      salesOrders: salesOrders.rows,
      units: units.rows,
      inspectors: inspectors.rows
    });

  } catch (error) {

    console.error(
      "Customer returns options error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to retrieve customer return options"
    });

  }
});

// Inspection History API
app.get("/api/inspection/history", async (req, res) => {
  try {

    const history = await pool.query(`
      SELECT
        ins.inspection_id,
        ins.inspection_time,
        ins.result,

        oa.activity_id,
        oa.attempt_no,
        oa.activity_status,

        pi.production_item_id,
        pi.barcode,

        po.production_order_id,

        i.item_code,
        i.item_name,
        r.revision_no,

        op.operation_name,

        inspector.employee_name
          AS inspector_name,

        ra.rework_authorization_id,
        ra.authorized_time,
        ra.instructions
          AS rework_instructions,

        supervisor.employee_name
          AS supervisor_name,

        return_operation.operation_name
          AS return_to_operation,

        CASE
          WHEN ra.rework_authorization_id IS NOT NULL
            THEN 'Authorized'

          WHEN ins.result = 'Fail'
            THEN 'Not authorized'

          ELSE 'Not required'
        END AS rework_status,

        COALESCE(
          defects.defect_details,
          '[]'::json
        ) AS defects

      FROM ppm.inspection ins

      JOIN ppm.operation_activity oa
        ON ins.activity_id =
           oa.activity_id

      JOIN ppm.production_item pi
        ON oa.production_item_id =
           pi.production_item_id

      JOIN ppm.production_order po
        ON pi.production_order_id =
           po.production_order_id

      JOIN ppm.routing r
        ON po.routing_id =
           r.routing_id

      JOIN ppm.item i
        ON r.item_id =
           i.item_id

      JOIN ppm.routing_step rs
        ON oa.routing_step_id =
           rs.routing_step_id

      JOIN ppm.operation op
        ON rs.operation_id =
           op.operation_id

      JOIN ppm.employee inspector
        ON ins.inspector_id =
           inspector.employee_id

      LEFT JOIN ppm.rework_authorization ra
        ON ins.inspection_id =
           ra.inspection_id

      LEFT JOIN ppm.employee supervisor
        ON ra.supervisor_id =
           supervisor.employee_id

      LEFT JOIN ppm.routing_step return_step
        ON ra.return_to_routing_step_id =
           return_step.routing_step_id

      LEFT JOIN ppm.operation return_operation
        ON return_step.operation_id =
           return_operation.operation_id

      LEFT JOIN LATERAL (
        SELECT
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'defect_code', dc.defect_code,
              'description', dc.description,
              'category', dc.category,
              'severity', dc.severity
            )
            ORDER BY dc.defect_code
          ) AS defect_details

        FROM ppm.inspection_defect idef

        JOIN ppm.defect_code dc
          ON idef.defect_code =
             dc.defect_code

        WHERE idef.inspection_id =
              ins.inspection_id

      ) defects ON true

      WHERE po.production_order_id
        BETWEEN 201 AND 205

        AND op.operation_name =
            'Final Inspection'

      ORDER BY
        ins.inspection_time DESC,
        ins.inspection_id DESC;
    `);

    res.json(history.rows);

  } catch (error) {

    console.error(
      "Inspection history error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to retrieve inspection history"
    });

  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `PPM API running at http://localhost:${PORT}`
  );
});
