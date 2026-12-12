
import { NavLink } from "react-router-dom";

const links = [
  { path: "/", label: "Dashboard" },
  { path: "/orders", label: "Production Orders" },
  { path: "/inspection", label: "Final Inspection" },
  { path: "/shipping", label: "Ready for Shipping" },
  { path: "/returns", label: "Customer Returns" },
  { path: "/history", label: "Inspection History" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h2 className="brand">PPM</h2>
      <p className="brand-subtitle">
        Quality Management
      </p>

      <nav aria-label="Main navigation">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        Pacific Precision Manufacturing
        <p>Group 4 | ISBA 3720</p>
      </div>
    </aside>
  );
}
