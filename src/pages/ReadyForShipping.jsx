import { API_URL } from "../api";
import { useEffect, useState } from "react";

function ReadyForShipping() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");

  async function fetchUnits() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        	`${API_URL}/api/shipping/ready`
      );

      if (!response.ok) {
        throw new Error(
          "Unable to retrieve quality-cleared units"
        );
      }

      const data = await response.json();
      setUnits(data);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUnits();
  }, []);

  // Retrieve unique production order IDs
  const orderIds = [
    ...new Set(
      units.map((unit) => unit.production_order_id)
    )
  ];

  // Retrieve unique product codes
  const productCodes = [
    ...new Set(
      units.map((unit) => unit.item_code)
    )
  ];

  // Search and filter production units
  const filteredUnits = units.filter((unit) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      unit.barcode.toLowerCase().includes(searchText) ||
      unit.item_code.toLowerCase().includes(searchText) ||
      unit.item_name.toLowerCase().includes(searchText) ||
      unit.production_order_id.includes(searchText);

    const matchesOrder =
      orderFilter === "all" ||
      unit.production_order_id === orderFilter;

    return matchesSearch && matchesOrder;
  });

  return (
    <div className="shipping-page">

      <h1>Ready for Shipping</h1>

      <p>
        View production units that have passed
        final quality inspection.
      </p>

      <button
        className="primary-button"
        onClick={fetchUnits}
        disabled={loading}
      >
        Refresh Units
      </button>

      {loading && (
        <p role="status">
          Loading quality-cleared units...
        </p>
      )}

      {error && (
        <p className="inspection-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>

          <div className="order-stats">

            <div className="order-stat-card shipping-stat">
              <h2>Quality-Cleared Units</h2>
              <strong>{units.length}</strong>
            </div>

            <div className="order-stat-card">
              <h2>Associated Orders</h2>
              <strong>{orderIds.length}</strong>
            </div>

            <div className="order-stat-card">
              <h2>Product Types</h2>
              <strong>{productCodes.length}</strong>
            </div>

          </div>

          <div className="shipping-notice">
            <strong>Quality Clearance Notice</strong>

            <p>
              These units have passed final quality
              inspection. Packing, shipment allocation,
              and shipment confirmation must be verified
              separately.
            </p>
          </div>

          <section className="orders-panel">

            <h2>Quality-Cleared Production Units</h2>

            <div className="order-filters">

              <div>
                <label htmlFor="shipping-search">
                  Search Units
                </label>

                <input
                  id="shipping-search"
                  type="search"
                  placeholder="Barcode, order or product..."
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="shipping-order">
                  Production Order
                </label>

                <select
                  id="shipping-order"
                  value={orderFilter}
                  onChange={(e) =>
                    setOrderFilter(e.target.value)
                  }
                >
                  <option value="all">
                    All Orders
                  </option>

                  {orderIds.map((id) => (
                    <option key={id} value={id}>
                      Order #{id}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="table-container">

              <table className="orders-table shipping-table">

                <caption>
                  Production units cleared by final
                  quality inspection
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Barcode</th>
                    <th scope="col">Order ID</th>
                    <th scope="col">Product</th>
                    <th scope="col">Revision</th>
                    <th scope="col">Inspector</th>
                    <th scope="col">Inspection Date</th>
                    <th scope="col">Quality Status</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredUnits.map((unit) => (
                    <tr key={unit.production_item_id}>

                      <td>{unit.barcode}</td>

                      <td>
                        {unit.production_order_id}
                      </td>

                      <td>
                        <strong>{unit.item_code}</strong>
                        <br />
                        <small>{unit.item_name}</small>
                      </td>

                      <td>
                        {unit.revision_no === 1
                          ? "A"
                          : unit.revision_no === 2
                          ? "B"
                          : unit.revision_no}
                      </td>

                      <td>{unit.inspector_name}</td>

                      <td>
                        {new Date(
                          unit.inspection_time
                        ).toLocaleDateString()}
                      </td>

                      <td>
                        <span className="shipping-status">
                          Quality Cleared
                        </span>
                      </td>

                    </tr>
                  ))}

                  {filteredUnits.length === 0 && (
                    <tr>
                      <td colSpan={7}>
                        No matching quality-cleared
                        units found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            <p role="status">
              Showing {filteredUnits.length} of{" "}
              {units.length} quality-cleared units.
            </p>

          </section>

        </>
      )}

    </div>
  );
}

export default ReadyForShipping;
