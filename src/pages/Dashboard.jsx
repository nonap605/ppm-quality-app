
import { API_URL } from "../api";
import { useEffect, useState } from "react";

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDashboard() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/dashboard`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve dashboard data");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  return (
    <div className="dashboard">
      <h1>Quality Management Dashboard</h1>

      <p>
        Final Quality, Packing & Shipping | Group 4
      </p>

      <button
        onClick={fetchDashboard}
        disabled={loading}
      >
        Refresh Data
      </button>

      {loading && (
        <p role="status">Loading dashboard data...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {!loading && !error && data && (
        <>
          <p role="status">
            Connected to live database
          </p>

          <div className="stats-grid">

            <div className="stat-card">
              <h2>Awaiting Inspection</h2>
              <p className="stat-number">
                {data.awaiting_inspection}
              </p>
              <p>Units awaiting final inspection</p>
            </div>

            <div className="stat-card">
              <h2>Passed Inspection</h2>
              <p className="stat-number">
                {data.passed_inspection}
              </p>
              <p>Units with passing results</p>
            </div>

            <div className="stat-card">
              <h2>Failed Inspection</h2>
              <p className="stat-number">
                {data.failed_inspection}
              </p>
              <p>Units with failing results</p>
            </div>

            <div className="stat-card">
              <h2>Authorized for Rework</h2>
              <p className="stat-number">
                {data.authorized_for_rework}
              </p>
              <p>Failed units approved for rework</p>
            </div>

          </div>

          <section>
            <h2>Production Overview</h2>

            <p>
              Total Production Units: {data.total_units}
            </p>

            <p>
              Failed Units Awaiting Authorization:{" "}
              {data.failed_inspection -
                data.authorized_for_rework}
            </p>

            <p>
              Inspection Completion Rate:{" "}
              {data.total_units > 0
                ? (
                    ((data.passed_inspection +
                      data.failed_inspection) /
                      data.total_units) *
                    100
                  ).toFixed(1)
                : "0.0"}
              %
            </p>
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
