  import { API_URL } from "../api";
  import { useEffect, useState } from "react";

  const API = `${API_URL}/api`;

  function FinalInspection() {
    const [units, setUnits] = useState([]);
    const [inspectors, setInspectors] = useState([]);
    const [defects, setDefects] = useState([]);

    const [unitId, setUnitId] = useState("");
    const [inspectorId, setInspectorId] = useState("");
    const [result, setResult] = useState("");
    const [selectedDefects, setSelectedDefects] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function fetchOptions() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API}/inspection/options`
        );

        if (!response.ok) {
          throw new Error("Unable to retrieve inspection options");
        }

        const data = await response.json();

        setUnits(data.units);
        setInspectors(data.inspectors);
        setDefects(data.defects);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => {
      fetchOptions();
    }, []);

    const selectedUnit = units.find(
      (unit) => unit.production_item_id === unitId
    );

    function toggleDefect(code) {
      setSelectedDefects((previous) =>
        previous.includes(code)
          ? previous.filter((item) => item !== code)
          : [...previous, code]
      );
    }

    function clearForm() {
      setUnitId("");
      setInspectorId("");
      setResult("");
      setSelectedDefects([]);
      setError("");
      setSuccess("");
    }

    async function submitInspection(event) {
      event.preventDefault();

      if (submitting) return;

      setError("");
      setSuccess("");

      if (!unitId || !inspectorId || !result) {
        setError("Complete all required fields.");
        return;
      }

      if (
        result === "Fail" &&
        selectedDefects.length === 0
      ) {
        setError("Select at least one defect code.");
        return;
      }

      setSubmitting(true);

      try {
        const response = await fetch(
          `${API}/inspection`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              production_item_id: unitId,
              inspector_id: inspectorId,
              result: result,
              defect_codes:
                result === "Fail" ? selectedDefects : []
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message);
        }

        clearForm();

        setSuccess(
          `Inspection successfully recorded for ${data.barcode}. Result: ${data.result}.`
        );

        await fetchOptions();

      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
    }

    return (
      <div className="final-inspection">

        <h1>Final Inspection</h1>

        <p>
          Inspect individual production units and
          record quality results.
        </p>

        <div className="order-stats">
          <div className="order-stat-card">
            <h2>Eligible for Initial Inspection</h2>
            <strong>
              {loading ? "..." : units.length}
            </strong>
          </div>
        </div>

        {loading && (
          <p role="status">
            Loading inspection options...
          </p>
        )}

        {error && (
          <p className="inspection-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="inspection-success" role="status">
            {success}
          </p>
        )}

        {!loading && (
          <section className="inspection-panel">

            <h2>Record Final Inspection</h2>

            {units.length === 0 && (
              <p role="status">
                No production units are currently
                eligible for initial inspection.
              </p>
            )}

            <form
              className="inspection-form"
              onSubmit={submitInspection}
            >

              <fieldset
                disabled={submitting || units.length === 0}
              >

                <legend>Inspection Details</legend>

                <div className="form-group">
                  <label htmlFor="production-unit">
                    Production Unit / Barcode *
                  </label>

                  <select
                    id="production-unit"
                    value={unitId}
                    onChange={(e) =>
                      setUnitId(e.target.value)
                    }
                    required
                  >
                    <option value="">
                      Select production unit
                    </option>

                    {units.map((unit) => (
                      <option
                        key={unit.production_item_id}
                        value={unit.production_item_id}
                      >
                        {unit.barcode} - {unit.item_code}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedUnit && (
                  <div className="unit-details">
                    <h3>Selected Production Unit</h3>

                    <p>
                      Order: {selectedUnit.production_order_id}
                    </p>

                    <p>
                      Barcode: {selectedUnit.barcode}
                    </p>

                    <p>
                      Product: {selectedUnit.item_code}
                    </p>

                    <p>
                      Description: {selectedUnit.item_name}
                    </p>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="inspector">
                    Quality Inspector *
                  </label>

                  <select
                    id="inspector"
                    value={inspectorId}
                    onChange={(e) =>
                      setInspectorId(e.target.value)
                    }
                    required
                  >
                    <option value="">
                      Select inspector
                    </option>

                    {inspectors.map((inspector) => (
                      <option
                        key={inspector.employee_id}
                        value={inspector.employee_id}
                      >
                        {inspector.employee_name}
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset className="result-fieldset">

                  <legend>Inspection Result *</legend>

                  <div className="result-options">

                    <label className="result-pass">
                      <input
                        type="radio"
                        name="result"
                        value="Pass"
                        checked={result === "Pass"}
                        onChange={() => {
                          setResult("Pass");
                          setSelectedDefects([]);
                        }}
                        required
                      />
                      Pass
                    </label>

                    <label className="result-fail">
                      <input
                        type="radio"
                        name="result"
                        value="Fail"
                        checked={result === "Fail"}
                        onChange={() => setResult("Fail")}
                        required
                      />
                      Fail
                    </label>

                  </div>
                </fieldset>

                {result === "Fail" && (
                  <fieldset className="defect-fieldset">

                    <legend>Defect Codes *</legend>

                    <p>Select at least one defect.</p>

                    {defects.map((defect) => (
                      <label
                        className="defect-option"
                        key={defect.defect_code}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDefects.includes(
                            defect.defect_code
                          )}
                          onChange={() =>
                            toggleDefect(defect.defect_code)
                          }
                        />

                        <span>
                          <strong>
                            {defect.defect_code}
                          </strong>

                          {" - "}

                          {defect.description}

                          <small>
                            {" "}({defect.severity})
                          </small>
                        </span>
                      </label>
                    ))}

                    <p className="inspection-warning">
                      Failed units require supervisor review
                      before rework can be authorized.
                    </p>

                  </fieldset>
                )}

                <div className="form-actions">

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Submitting..."
                      : "Submit Inspection"}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={clearForm}
                  >
                    Clear Form
                  </button>

                </div>

              </fieldset>

            </form>

          </section>
        )}

      </div>
    );
  }

  export default FinalInspection;
