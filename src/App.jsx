
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import ProductionOrders from "./pages/ProductionOrders";
import FinalInspection from "./pages/FinalInspection";
import ReadyForShipping from "./pages/ReadyForShipping";
import CustomerReturns from "./pages/CustomerReturns";
import InspectionHistory from "./pages/InspectionHistory";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>

      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="app-layout">

        <Sidebar />

        <main
          className="main-content"
          id="main-content"
          tabIndex={-1}
        >

          <Routes>

            <Route
              path="/"
              element={<Dashboard />}
            />

            <Route
              path="/orders"
              element={<ProductionOrders />}
            />

            <Route
              path="/inspection"
              element={<FinalInspection />}
            />

            <Route
              path="/shipping"
              element={<ReadyForShipping />}
            />

            <Route
              path="/returns"
              element={<CustomerReturns />}
            />

            <Route
              path="/history"
              element={<InspectionHistory />}
            />

          </Routes>

        </main>

      </div>

    </BrowserRouter>
  );
}
