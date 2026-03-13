/**
 * RoleSelect — Landing page with three role selection cards.
 * Users pick their role to proceed to the appropriate login page.
 */

import { useNavigate } from "react-router-dom";

const roles = [
  {
    key: "student",
    icon: "🎓",
    label: "Student",
    description: "Access announcements and ask questions",
    path: "/login/student",
    color: "#4ecdc4",
  },
  {
    key: "faculty",
    icon: "🧑‍🏫",
    label: "Faculty",
    description: "Post announcements and upload documents",
    path: "/login/faculty",
    color: "#6c63ff",
  },
  {
    key: "admin",
    icon: "🛡️",
    label: "Admin",
    description: "Manage your college platform",
    path: "/login/admin",
    color: "#ffd93d",
  },
];

export default function RoleSelect() {
  const navigate = useNavigate();

  return (
    <div className="auth-page">
      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 900, padding: "0 24px" }}>
        {/* Branding */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <h1
            style={{
              fontFamily: "'Sora', sans-serif",
              fontSize: 40,
              fontWeight: 700,
              background: "var(--gradient-primary)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              marginBottom: 8,
            }}
          >
            ChatWave
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 16, fontFamily: "'DM Sans', sans-serif" }}>
            Select your role to continue
          </p>
        </div>

        {/* Role Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 24,
          }}
        >
          {roles.map((role) => (
            <button
              key={role.key}
              id={`role-card-${role.key}`}
              onClick={() => navigate(role.path)}
              style={{
                background: "var(--bg-secondary)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-xl)",
                padding: "40px 28px",
                cursor: "pointer",
                transition: "all 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 16,
                position: "relative",
                overflow: "hidden",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = role.color;
                e.currentTarget.style.boxShadow = `0 0 30px ${role.color}33, 0 4px 24px rgba(0,0,0,0.3)`;
                e.currentTarget.style.transform = "translateY(-6px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.boxShadow = "var(--shadow-card)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <span style={{ fontSize: 52, lineHeight: 1 }}>{role.icon}</span>
              <h2
                style={{
                  fontFamily: "'Sora', sans-serif",
                  fontSize: 22,
                  fontWeight: 700,
                  color: role.color,
                  margin: 0,
                }}
              >
                {role.label}
              </h2>
              <p
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 14,
                  color: "var(--text-secondary)",
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                {role.description}
              </p>
            </button>
          ))}
        </div>

        {/* Register link */}
        <div
          style={{
            textAlign: "center",
            marginTop: 40,
            fontSize: 14,
            color: "var(--text-secondary)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          Don't have an account?{" "}
          <a
            href="/register"
            onClick={(e) => {
              e.preventDefault();
              navigate("/register");
            }}
            style={{ color: "var(--accent-primary)", fontWeight: 500 }}
          >
            Create one
          </a>
        </div>
      </div>
    </div>
  );
}
