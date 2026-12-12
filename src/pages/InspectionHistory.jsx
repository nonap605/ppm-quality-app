import { API_URL } from "../api";
import { useEffect, useState } from "react";

function InspectionHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");
  const [orderFilter, setOrderFilter] = useState("all");
  const [reworkFilter, setReworkFilter] = useState("all");

  const [selectedRecord, setSelectedRecord] = useState(null);

  // Retrieve historical inspection records
  async function fetchHistory() {
    setLoading(true);
    setError("");
    setSelectedRecord(null);

    try {
      const response = await fetch(
        `${API_URL}/api/inspection/history`
      );

      if (!response.ok) {
        throw new Error(
          "Unable to retrieve inspection history"
        );
      }

      const data = await response.json();
      setRecords(data);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHistory();
  }, []);

  // Calculate inspection statistics
  const totalInspections = records.length;

  const passedInspections = records.filter(
    (record) => record.result === "Pass"
  ).length;

  const failedInspections = records.filter(
    (record) => record.result === "Fail"
  ).length;

  const authorizedRework = records.filter(
    (record) => record.rework_status === "Authorized"
  ).length;

  const orderIds = [
    ...new Set(
      records.map(
        (record) => record.production_order_id
      )
    )
  ].sort((a, b) => Number(a) - Number(b));

  // Search and filter inspection records
  const filteredRecords = records.filter((record) => {
    const searchText = search.trim().toLowerCase();

    const defectText = record.defects
      .map(
        (defect) =>
          `${defect.defect_code} ${defect.description}`
      )
      .join(" ");

    const searchableText = [
      record.inspection_id,
      record.barcode,
      record.production_order_id,
      record.item_code,
      record.item_name,
      record.inspector_name,
      defectText
    ].join(" ").toLowerCase();

    const matchesSearch =
      searchableText.includes(searchText);

    const matchesResult =
      resultFilter === "all" ||
      record.result === resultFilter;

    const matchesOrder =
      orderFilter === "all" ||
      record.production_order_id === orderFilter;

    const matchesRework =
      reworkFilter === "all" ||
      record.rework_status === reworkFilter;

    return (
      matchesSearch &&
      matchesResult &&
      matchesOrder &&
      matchesRework
    );
  });

  // Reset all search filters
  function resetFilters() {
    setSearch("");
    setResultFilter("all");
    setOrderFilter("all");
    setReworkFilter("all");
  }

  // Format database timestamps
  function formatDate(value) {
    return value
      ? new Date(value).toLocaleString()
      : "—";
  }

  return (
    <div className="history-page">

      <h1>Inspection History</h1>

      <p>
        Review historical quality inspections,
        recorded defects, and rework authorizations.
      </p>

      <button
        className="primary-button"
        onClick={fetchHistory}
        disabled={loading}
      >
        Refresh History
      </button>

      {loading && (
        <p role="status">
          Loading inspection history...
        </p>
      )}

      {error && (
        <p className="inspection-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>

          <div className="order-stats history-stats">

            <div className="order-stat-card">
              <h2>Total Inspections</h2>
              <strong>{totalInspections}</strong>
            </div>

            <div className="order-stat-card history-pass">
              <h2>Passed Inspections</h2>
              <strong>{passedInspections}</strong>
            </div>

            <div className="order-stat-card history-fail">
              <h2>Failed Inspections</h2>
              <strong>{failedInspections}</strong>
            </div>

            <div className="order-stat-card history-rework">
              <h2>Rework Authorized</h2>
              <strong>{authorizedRework}</strong>
            </div>

          </div>

          <div className="history-notice">
            <strong>Historical Records</strong>
            <p>
              This page displays all recorded final
              inspection attempts. Rework authorization
              does not indicate that rework has been
              completed or that the product has passed
              reinspection.
            </p>
          </div>

          <section className="orders-panel">

            <h2>Inspection Records</h2>

            <div className="history-filters">

              <div className="form-group">
                <label htmlFor="history-search">
                  Search Records
                </label>

                <input
                  id="history-search"
                  type="search"
                  placeholder="Barcode, product, defect..."
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="history-result">
                  Inspection Result
                </label>

                <select
                  id="history-result"
                  value={resultFilter}
                  onChange={(e) =>
                    setResultFilter(e.target.value)
                  }
                >
                  <option value="all">All Results</option>
                  <option value="Pass">Pass</option>
                  <option value="Fail">Fail</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="history-order">
                  Production Order
                </label>

                <select
                  id="history-order"
                  value={orderFilter}
                  onChange={(e) =>
                    setOrderFilter(e.target.value)
                  }
                >
                  <option value="all">All Orders</option>

                  {orderIds.map((id) => (
                    <option key={id} value={id}>
                      Order #{id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="history-rework">
                  Rework Authorization
                </label>

                <select
                  id="history-rework"
                  value={reworkFilter}
                  onChange={(e) =>
                    setReworkFilter(e.target.value)
                  }
                >
                  <option value="all">All Records</option>
                  <option value="Authorized">
                    Authorized
                  </option>
                  <option value="Not authorized">
                    Not authorized
                  </option>
                  <option value="Not required">
                    Not required
                  </option>
                </select>
              </div>

            </div>

            <button
              className="secondary-button"
              onClick={resetFilters}
            >
              Reset Filters
            </button>

            <div className="table-container">

              <table className="orders-table history-table">

                <caption>
                  Historical final inspection records
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Inspection ID</th>
                    <th scope="col">Barcode</th>
                    <th scope="col">Order</th>
                    <th scope="col">Product</th>
                    <th scope="col">Attempt</th>
                    <th scope="col">Inspector</th>
                    <th scope="col">Date and Time</th>
                    <th scope="col">Result</th>
                    <th scope="col">Defects</th>
                    <th scope="col">Rework Status</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredRecords.map((record) => (
                    <tr key={record.inspection_id}>

                      <td>#{record.inspection_id}</td>

                      <td>{record.barcode}</td>

                      <td>{record.production_order_id}</td>

                      <td>{record.item_code}</td>

                      <td>{record.attempt_no}</td>

                      <td>{record.inspector_name}</td>

                      <td>
                        {formatDate(record.inspection_time)}
                      </td>

                      <td>
                        <span
                          className={
                            record.result === "Pass"
                              ? "history-badge pass-badge"
                              : "history-badge fail-badge"
                          }
                        >
                          {record.result}
                        </span>
                      </td>

                      <td>{record.defects.length}</td>

                      <td>
                        <span
                          className={
                            record.rework_status === "Authorized"
                              ? "history-badge rework-badge"
                              : "history-badge neutral-badge"
                          }
                        >
                          {record.rework_status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="details-button"
                          aria-label={
                            `View inspection ${record.inspection_id} details for ${record.barcode}`
                          }
                          onClick={() =>
                            setSelectedRecord(record)
                          }
                        >
                          View Details
                        </button>
                      </td>

                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={11}>
                        No matching inspection records found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            <p role="status">
              Showing {filteredRecords.length} of{" "}
              {records.length} inspection records.
            </p>

          </section>

          {selectedRecord && (
            <section
              className="orders-panel history-details"
              aria-labelledby="inspection-details-title"
            >

              <div className="history-details-header">
                <h2 id="inspection-details-title">
                  Inspection #{selectedRecord.inspection_id}
                  {" — "}
                  {selectedRecord.barcode}
                </h2>

                <button
                  className="secondary-button"
                  onClick={() => setSelectedRecord(null)}
                >
                  Close Details
                </button>
              </div>

              <h3>Inspection Information</h3>

              <div className="history-details-grid">

                <div>
                  <strong>Product</strong>
                  <p>{selectedRecord.item_name}</p>
                </div>

                <div>
                  <strong>Product Code</strong>
                  <p>{selectedRecord.item_code}</p>
                </div>

                <div>
                  <strong>Revision</strong>
                  <p>{selectedRecord.revision_no}</p>
                </div>

                <div>
                  <strong>Production Order</strong>
                  <p>#{selectedRecord.production_order_id}</p>
                </div>

                <div>
                  <strong>Operation</strong>
                  <p>{selectedRecord.operation_name}</p>
                </div>

                <div>
                  <strong>Inspection Attempt</strong>
                  <p>{selectedRecord.attempt_no}</p>
                </div>

                <div>
                  <strong>Inspector</strong>
                  <p>{selectedRecord.inspector_name}</p>
                </div>

                <div>
                  <strong>Inspection Date</strong>
                  <p>
                    {formatDate(
                      selectedRecord.inspection_time
                    )}
                  </p>
                </div>

                <div>
                  <strong>Inspection Result</strong>
                  <p>{selectedRecord.result}</p>
                </div>

                <div>
                  <strong>Activity Status</strong>
                  <p>{selectedRecord.activity_status}</p>
                </div>

              </div>

              <h3>Recorded Defects</h3>

              {selectedRecord.defects.length === 0 ? (
                <p>No defects recorded.</p>
              ) : (
                <div className="table-container">

                  <table className="orders-table">

                    <caption>
                      Defects associated with this inspection
                    </caption>

                    <thead>
                      <tr>
                        <th scope="col">Defect Code</th>
                        <th scope="col">Description</th>
                        <th scope="col">Category</th>
                        <th scope="col">Severity</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedRecord.defects.map((defect) => (
                        <tr key={defect.defect_code}>
                          <td>{defect.defect_code}</td>
                          <td>{defect.description || "—"}</td>
                          <td>{defect.category || "—"}</td>
                          <td>{defect.severity || "—"}</td>
                        </tr>
                      ))}
                    </tbody>

                  </table>

                </div>
              )}

              <h3>Rework Authorization</h3>

              <div className="history-details-grid">

                <div>
                  <strong>Authorization Status</strong>
                  <p>{selectedRecord.rework_status}</p>
                </div>

                {selectedRecord.rework_authorization_id && (
                  <>

                    <div>
                      <strong>Authorization ID</strong>
                      <p>
                        #{selectedRecord.rework_authorization_id}
                      </p>
                    </div>

                    <div>
                      <strong>Supervisor</strong>
                      <p>{selectedRecord.supervisor_name}</p>
                    </div>

                    <div>
                      <strong>Authorization Date</strong>
                      <p>
                        {formatDate(
                          selectedRecord.authorized_time
                        )}
                      </p>
                    </div>

                    <div>
                      <strong>Return to Operation</strong>
                      <p>
                        {selectedRecord.return_to_operation}
                      </p>
                    </div>

                    <div>
                      <strong>Rework Instructions</strong>
                      <p>
                        {selectedRecord.rework_instructions
                          || "No instructions recorded."}
                      </p>
                    </div>

                  </>
                )}

              </div>

            </section>
          )}

        </>
      )}

    </div>
  );
}

export default InspectionHistory;
