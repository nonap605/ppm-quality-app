import { API_URL } from "../api";
import { useEffect, useState } from "react";

function CustomerReturns() {
  const [salesOrders, setSalesOrders] = useState([]);
  const [units, setUnits] = useState([]);
  const [inspectors, setInspectors] = useState([]);

  const [salesOrderId, setSalesOrderId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [reason, setReason] = useState("");
  const [evaluation, setEvaluation] = useState("");
  const [disposition, setDisposition] = useState("");
  const [notes, setNotes] = useState("");

  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Retrieve live database options
  useEffect(() => {
    async function fetchOptions() {
      try {
        const response = await fetch(
           `${API_URL}/api/returns/options`
        );

        if (!response.ok) {
          throw new Error(
            "Unable to retrieve customer return options"
          );
        }

        const data = await response.json();

        setSalesOrders(data.salesOrders);
        setUnits(data.units);
        setInspectors(data.inspectors);

      } catch (err) {
        setLoadError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchOptions();
  }, []);

  // Find selected sales order
  const selectedOrder = salesOrders.find(
    (order) => order.sales_order_id === salesOrderId
  );

  // Filter candidate units by sales order
  const availableUnits = units.filter(
    (unit) => unit.sales_order_id === salesOrderId
  );

  const selectedUnit = availableUnits.find(
    (unit) => unit.production_item_id === unitId
  );

  const selectedInspector = inspectors.find(
    (inspector) => inspector.employee_id === inspectorId
  );

  // Determine available dispositions
  const dispositionOptions = {
    "Usable": ["Return to usable inventory"],
    "Repairable": ["Repair / Rework"],
    "Unusable": ["Scrap"],
    "Pending evaluation": ["Pending evaluation"]
  };

  // Local date for date validation
  const today = new Date();
  const localToday = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  ).toISOString().split("T")[0];

  // Reset form fields
  function resetForm() {
    setSalesOrderId("");
    setUnitId("");
    setInspectorId("");
    setReturnDate("");
    setReason("");
    setEvaluation("");
    setDisposition("");
    setNotes("");
    setError("");
  }

  function clearForm() {
    resetForm();
    setSuccess("");
  }

  // Submit a temporary demonstration return
  function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !selectedOrder ||
      !selectedUnit ||
      !selectedInspector ||
      !returnDate ||
      !reason.trim() ||
      !evaluation ||
      !disposition
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (returnDate > localToday) {
      setError("Return date cannot be in the future.");
      return;
    }

    if (
      returnDate <
      selectedOrder.order_date.slice(0, 10)
    ) {
      setError(
        "Return date cannot precede the sales order date."
      );
      return;
    }

    if (
      !dispositionOptions[evaluation]?.includes(disposition)
    ) {
      setError(
        "Disposition must match the quality evaluation."
      );
      return;
    }

    const duplicate = returns.some(
      (record) =>
        record.production_item_id === unitId
    );

    if (duplicate) {
      setError(
        "This unit already has a return in this session."
      );
      return;
    }

    const newReturn = {
      return_id: `DEMO-${String(
        returns.length + 1
      ).padStart(3, "0")}`,

      sales_order_id: salesOrderId,
      customer_name: selectedOrder.customer_name,
      production_item_id: unitId,
      barcode: selectedUnit.barcode,
      item_code: selectedUnit.item_code,
      return_date: returnDate,
      reason: reason.trim(),
      inspector: selectedInspector.employee_name,
      evaluation,
      disposition,
      notes: notes.trim()
    };

    setReturns((previous) => [
      newReturn,
      ...previous
    ]);

    resetForm();

    setSuccess(
      `Demonstration return ${newReturn.return_id} recorded successfully.`
    );
  }

  return (
    <div className="returns-page">

      <h1>Customer Returns</h1>

      <p>
        Register customer returns and evaluate
        returned production units.
      </p>

      <div className="returns-notice">
        <strong>Demonstration Mode</strong>
        <p>
          Customer and product information is retrieved
          from Supabase. Return records are temporary
          and are not saved to the database.
          Production allocations do not confirm that
          individual units were shipped to customers.
        </p>
      </div>

      <div className="order-stats">

        <div className="order-stat-card">
          <h2>Customer Orders</h2>
          <strong>{salesOrders.length}</strong>
        </div>

        <div className="order-stat-card">
          <h2>Candidate Units</h2>
          <strong>
            {new Set(
              units.map((unit) => unit.production_item_id)
            ).size}
          </strong>
        </div>

        <div className="order-stat-card">
          <h2>Session Returns</h2>
          <strong>{returns.length}</strong>
        </div>

      </div>

      {loading && (
        <p role="status">
          Loading customer return options...
        </p>
      )}

      {loadError && (
        <p className="inspection-error" role="alert">
          {loadError}
        </p>
      )}

      {!loading && !loadError && (
        <section className="inspection-panel">

          <h2>Register Customer Return</h2>

          <form
            className="inspection-form"
            onSubmit={handleSubmit}
          >

            <div className="returns-form-grid">

              <div className="form-group">
                <label htmlFor="return-order">
                  Sales Order *
                </label>

                <select
                  id="return-order"
                  value={salesOrderId}
                  required
                  onChange={(e) => {
                    setSalesOrderId(e.target.value);
                    setUnitId("");
                  }}
                >
                  <option value="">
                    Select sales order
                  </option>

                  {salesOrders.map((order) => (
                    <option
                      key={order.sales_order_id}
                      value={order.sales_order_id}
                    >
                      Order #{order.sales_order_id}
                      {" - "}
                      {order.customer_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="return-customer">
                  Customer Name
                </label>

                <input
                  id="return-customer"
                  value={selectedOrder?.customer_name || ""}
                  placeholder="Automatically populated"
                  readOnly
                />
              </div>

              <div className="form-group">
                <label htmlFor="return-unit">
                  Candidate Product Barcode *
                </label>

                <select
                  id="return-unit"
                  value={unitId}
                  disabled={!salesOrderId}
                  required
                  onChange={(e) =>
                    setUnitId(e.target.value)
                  }
                >
                  <option value="">
                    Select product barcode
                  </option>

                  {availableUnits.map((unit) => (
                    <option
                      key={unit.production_item_id}
                      value={unit.production_item_id}
                    >
                      {unit.barcode} - {unit.item_code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="return-date">
                  Return Date *
                </label>

                <input
                  id="return-date"
                  type="date"
                  value={returnDate}
                  max={localToday}
                  min={
                    selectedOrder?.order_date.slice(0, 10)
                  }
                  required
                  onChange={(e) =>
                    setReturnDate(e.target.value)
                  }
                />
              </div>

            </div>

            {selectedUnit && (
              <div className="unit-details">
                <div>
                  <strong>Product</strong>
                  <p>{selectedUnit.item_name}</p>
                </div>

                <div>
                  <strong>Production Order</strong>
                  <p>
                    #{selectedUnit.production_order_id}
                  </p>
                </div>

                <div>
                  <strong>Revision</strong>
                  <p>{selectedUnit.revision_no}</p>
                </div>

                <div>
                  <strong>Barcode</strong>
                  <p>{selectedUnit.barcode}</p>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="return-reason">
                Reason for Return *
              </label>

              <textarea
                id="return-reason"
                rows={4}
                value={reason}
                required
                placeholder="Describe the customer's complaint..."
                onChange={(e) =>
                  setReason(e.target.value)
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="return-inspector">
                Quality Inspector *
              </label>

              <select
                id="return-inspector"
                value={inspectorId}
                required
                onChange={(e) =>
                  setInspectorId(e.target.value)
                }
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

            <div className="returns-form-grid">

              <div className="form-group">
                <label htmlFor="return-evaluation">
                  Quality Evaluation *
                </label>

                <select
                  id="return-evaluation"
                  value={evaluation}
                  required
                  onChange={(e) => {
                    setEvaluation(e.target.value);
                    setDisposition("");
                  }}
                >
                  <option value="">
                    Select evaluation
                  </option>
                  <option value="Usable">Usable</option>
                  <option value="Repairable">
                    Repairable
                  </option>
                  <option value="Unusable">
                    Unusable
                  </option>
                  <option value="Pending evaluation">
                    Pending evaluation
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="return-disposition">
                  Recommended Disposition *
                </label>

                <select
                  id="return-disposition"
                  value={disposition}
                  disabled={!evaluation}
                  required
                  onChange={(e) =>
                    setDisposition(e.target.value)
                  }
                >
                  <option value="">
                    Select disposition
                  </option>

                  {(dispositionOptions[evaluation] || [])
                    .map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                </select>
              </div>

            </div>

            <div className="form-group">
              <label htmlFor="return-notes">
                Additional Notes
              </label>

              <textarea
                id="return-notes"
                rows={3}
                value={notes}
                placeholder="Enter quality evaluation notes..."
                onChange={(e) =>
                  setNotes(e.target.value)
                }
              />
            </div>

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

            <div className="form-actions">

              <button
                type="submit"
                className="primary-button"
              >
                Submit Demo Return
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={clearForm}
              >
                Clear Form
              </button>

            </div>

          </form>

        </section>
      )}

      <section className="orders-panel returns-history">

        <h2>Session Return History</h2>

        <p>
          Temporary records from this page session.
          Refreshing or leaving this page clears them.
        </p>

        <div className="table-container">

          <table className="orders-table returns-table">

            <caption>
              Demonstration customer return records
            </caption>

            <thead>
              <tr>
                <th scope="col">Return ID</th>
                <th scope="col">Customer</th>
                <th scope="col">Barcode</th>
                <th scope="col">Date</th>
                <th scope="col">Reason</th>
                <th scope="col">Inspector</th>
                <th scope="col">Evaluation</th>
                <th scope="col">Disposition</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>

            <tbody>

              {returns.map((record) => (
                <tr key={record.return_id}>
                  <td>{record.return_id}</td>
                  <td>{record.customer_name}</td>
                  <td>{record.barcode}</td>
                  <td>{record.return_date}</td>
                  <td>{record.reason}</td>
                  <td>{record.inspector}</td>
                  <td>{record.evaluation}</td>
                  <td>{record.disposition}</td>
                  <td>{record.notes || "—"}</td>
                </tr>
              ))}

              {returns.length === 0 && (
                <tr>
                  <td colSpan={9}>
                    No demonstration returns recorded.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}

export default CustomerReturns;
