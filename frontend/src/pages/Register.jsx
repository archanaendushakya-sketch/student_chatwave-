/**
 * Register page — wraps the RegisterForm component with a back link.
 */

import { Link } from "react-router-dom";
import RegisterForm from "../components/Auth/RegisterForm";

export default function Register() {
  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          position: "fixed",
          top: 20,
          left: 24,
          zIndex: 10,
        }}
      >
        <Link
          to="/"
          id="register-back-link"
          style={{
            color: "var(--text-secondary)",
            fontSize: 22,
            textDecoration: "none",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-primary)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
        >
          ← <span style={{ fontSize: 13, fontFamily: "'Sora', sans-serif" }}>Back</span>
        </Link>
      </div>
      <RegisterForm />
    </div>
  );
}
