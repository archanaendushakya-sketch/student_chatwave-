/**
 * StudentLogin — Login page for student role with teal accent.
 */

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";

export default function StudentLogin() {
  const [collegeId, setCollegeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const accentColor = "#4ecdc4";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await authService.login({
        college_id: collegeId,
        password,
        role: "student",
      });
      login(data);
      navigate("/student");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ position: "relative" }}>
        {/* Back button */}
        <Link
          to="/"
          id="student-login-back"
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            color: "var(--text-secondary)",
            fontSize: 22,
            textDecoration: "none",
            transition: "var(--transition)",
            lineHeight: 1,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = accentColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
        >
          ← <span style={{ fontSize: 13, fontFamily: "'Sora', sans-serif" }}>Back</span>
        </Link>

        {/* Role header */}
        <div style={{ textAlign: "center", marginBottom: 32, marginTop: 12 }}>
          <span style={{ fontSize: 48, display: "block", marginBottom: 8 }}>🎓</span>
          <h1 className="auth-title" style={{ color: accentColor }}>Student Login</h1>
          <p className="auth-subtitle">Sign in to access your dashboard</p>
        </div>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="student-college-id">College ID</label>
            <input
              id="student-college-id"
              type="text"
              className="input-field"
              placeholder="Enter your College ID"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              required
              autoComplete="username"
              onFocus={(e) => {
                e.target.style.borderColor = accentColor;
                e.target.style.boxShadow = `0 0 0 3px ${accentColor}26`;
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "var(--border)";
                e.target.style.boxShadow = "none";
              }}
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="student-password">Password</label>
            <input
              id="student-password"
              type="password"
              className="input-field"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              onFocus={(e) => {
                e.target.style.borderColor = accentColor;
                e.target.style.boxShadow = `0 0 0 3px ${accentColor}26`;
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "var(--border)";
                e.target.style.boxShadow = "none";
              }}
            />
          </div>

          <button
            type="submit"
            className="btn"
            id="student-login-submit"
            style={{
              width: "100%",
              marginTop: 8,
              background: accentColor,
              color: "#0f1117",
              fontWeight: 700,
              boxShadow: `0 4px 14px ${accentColor}66`,
            }}
            disabled={loading}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = "translateY(-1px)";
                e.currentTarget.style.boxShadow = `0 6px 20px ${accentColor}80`;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = `0 4px 14px ${accentColor}66`;
            }}
          >
            {loading ? "Signing in..." : "Sign In as Student"}
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account?{" "}
          <Link to="/register">Create one</Link>
        </div>

        <div style={{
          marginTop: "24px",
          padding: "16px",
          borderRadius: "10px",
          border: "1px dashed #2d2f45",
          backgroundColor: "#1a1d27",
        }}>
          <p style={{ color: "#5c5c7a", fontSize: "12px", marginBottom: "8px" }}>
            🧪 TEST CREDENTIALS
          </p>
          <p style={{ color: "#9e9eb8", fontSize: "13px", margin: "4px 0" }}>
            College ID: <strong style={{ color: "#e8eaf6" }}>STU001</strong>
          </p>
          <p style={{ color: "#9e9eb8", fontSize: "13px", margin: "4px 0" }}>
            Password: <strong style={{ color: "#e8eaf6" }}>student123</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
