import { API_URL } from "../api";
import { useEffect, useState } from "react";

function ProductionOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function fetchOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve production orders");
      }

      const data = await response.json();
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const totalPlanned = orders.reduce(
    (total, order) => total + order.quantity_planned,
    0
  );

  const releasedOrders = orders.filter(
    (order) => order.order_status === "Released"
  ).length;

  const filteredOrders = orders.filter((order) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      String(order.production_order_id).includes(searchText) ||
      order.item_code.toLowerCase().includes(searchText) ||
      order.item_name.toLowerCase().includes(searchText);

    const matchesFilter =
      filter === "all" ||
      (filter === "passed" &&
        order.passed_units === order.quantity_planned) ||
      (filter === "failed" && order.failed_units > 0) ||
      (filter === "awaiting" &&
        order.awaiting_inspection > 0);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="production-orders">
      <h1>Production Orders</h1>

      <p>
        View and monitor Group 4 production orders.
      </p>

      <button
        className="primary-button"
        onClick={fetchOrders}
        disabled={loading}
      >
        Refresh Orders
      </button>

      {loading && (
        <p role="status">Loading production orders...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {!loading && !error && (
        <>
          <div className="order-stats">
            <div className="order-stat-card">
              <h2>Production Orders</h2>
              <strong>{orders.length}</strong>
            </div>

            <div className="order-stat-card">
              <h2>Planned Units</h2>
              <strong>{totalPlanned}</strong>
            </div>

            <div className="order-stat-card">
              <h2>Released Orders</h2>
              <strong>{releasedOrders}</strong>
            </div>
          </div>

          <section className="orders-panel">
            <h2>All Production Orders</h2>

            <div className="order-filters">
              <div>
                <label htmlFor="order-search">
                  Search Orders
                </label>

                <input
                  id="order-search"
                  type="search"
                  placeholder="Order ID or product..."
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="inspection-filter">
                  Inspection Status
                </label>

                <select
                  id="inspection-filter"
                  value={filter}
                  onChange={(e) =>
                    setFilter(e.target.value)
                  }
                >
                  <option value="all">All Orders</option>
                  <option value="passed">
                    All Units Passed
                  </option>
                  <option value="failed">
                    Has Failed Units
                  </option>
                  <option value="awaiting">
                    Awaiting Inspection
                  </option>
                </select>
              </div>
            </div>

            <div className="table-container">
              <table className="orders-table">
                <caption>
                  Group 4 production orders and inspection results
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Order ID</th>
                    <th scope="col">Product</th>
                    <th scope="col">Revision</th>
                    <th scope="col">Planned</th>
                    <th scope="col">Passed</th>
                    <th scope="col">Failed</th>
                    <th scope="col">Awaiting</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.production_order_id}>
                      <td>
                        {order.production_order_id}
                      </td>

                      <td>
                        <strong>{order.item_code}</strong>
                        <br />
                        <small>{order.item_name}</small>
                      </td>

                      <td>
                        {order.revision_no === 1
                          ? "A"
                          : order.revision_no === 2
                          ? "B"
                          : order.revision_no}
                      </td>

                      <td>{order.quantity_planned}</td>

                      <td className="passed-text">
                        {order.passed_units}
                      </td>

                      <td className="failed-text">
                        {order.failed_units}
                      </td>

                      <td className="awaiting-text">
                        {order.awaiting_inspection}
                      </td>

                      <td>{order.order_status}</td>
                    </tr>
                  ))}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={8}>
                        No matching production orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p role="status">
              Showing {filteredOrders.length} of{" "}
              {orders.length} production orders.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

export default ProductionOrders;
