/**
 * Navbar — Top navigation bar with branding, user info, and logout.
 */

import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Navbar({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getInitials = (name) => {
    return name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span style={{ fontSize: "24px" }}>🌊</span>
        <span className="navbar-logo">ChatWave</span>
      </div>

      {user && (
        <div className="navbar-user">
          <div style={{ textAlign: "right" }}>
            <div className="navbar-name">{user.name}</div>
            <div className="navbar-role">{user.role}</div>
          </div>
          <div className="navbar-avatar">{getInitials(user.name)}</div>
          {children}
          <button className="btn btn-ghost" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
