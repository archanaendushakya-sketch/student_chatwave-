/**
 * RegisterForm — User registration form with role selection.
 */

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";

export default function RegisterForm() {
  const [formData, setFormData] = useState({
    name: "",
    college_id: "",
    password: "",
    confirmPassword: "",
    role: "student",
    department: "",
    college_name: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;
      await authService.register(registerData);
      setSuccess("Registration successful! Redirecting to login...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Join ChatWave</h1>
        <p className="auth-subtitle">Create your account</p>

        {error && <div className="auth-error">{error}</div>}
        {success && (
          <div
            className="auth-error"
            style={{
              background: "rgba(107, 203, 119, 0.1)",
              borderColor: "rgba(107, 203, 119, 0.3)",
              color: "var(--success)",
            }}
          >
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              name="name"
              className="input-field"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-college-id">College / Faculty ID</label>
            <input
              id="reg-college-id"
              type="text"
              name="college_id"
              className="input-field"
              placeholder="e.g. STU2024001 or FAC001"
              value={formData.college_id}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-college-name">College Name</label>
            <input
              id="reg-college-name"
              type="text"
              name="college_name"
              className="input-field"
              placeholder="Enter your college name"
              value={formData.college_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-department">Department</label>
            <input
              id="reg-department"
              type="text"
              name="department"
              className="input-field"
              placeholder="e.g. Computer Science"
              value={formData.department}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Role</label>
            <div className="radio-group">
              {["student", "faculty", "admin"].map((role) => (
                <div className="radio-option" key={role}>
                  <input
                    type="radio"
                    name="role"
                    id={`role-${role}`}
                    value={role}
                    checked={formData.role === role}
                    onChange={handleChange}
                  />
                  <label htmlFor={`role-${role}`}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              name="password"
              className="input-field"
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-confirm-password">Confirm Password</label>
            <input
              id="reg-confirm-password"
              type="password"
              name="confirmPassword"
              className="input-field"
              placeholder="Re-enter your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "8px" }}
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{" "}
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
