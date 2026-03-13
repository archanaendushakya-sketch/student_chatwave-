/**
 * App.jsx — Root application component with React Router.
 * Implements role-based routing and protected routes.
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import RoleSelect from "./pages/RoleSelect";
import StudentLogin from "./pages/StudentLogin";
import FacultyLogin from "./pages/FacultyLogin";
import AdminLogin from "./pages/AdminLogin";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import FacultyDashboard from "./pages/FacultyDashboard";
import AdminDashboard from "./pages/AdminDashboard";

/**
 * ProtectedRoute — Redirects to role select if user is not authenticated.
 * Optionally restricts access by role.
 */
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: "var(--bg-primary)",
          color: "var(--text-muted)",
          fontFamily: "'Sora', sans-serif",
        }}
      >
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard
    switch (user.role) {
      case "student":
        return <Navigate to="/student" replace />;
      case "faculty":
        return <Navigate to="/faculty" replace />;
      case "admin":
        return <Navigate to="/admin" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return children;
}

/**
 * AuthRedirect — Redirects authenticated users to their dashboard.
 */
function AuthRedirect({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user) {
    switch (user.role) {
      case "student":
        return <Navigate to="/student" replace />;
      case "faculty":
        return <Navigate to="/faculty" replace />;
      case "admin":
        return <Navigate to="/admin" replace />;
      default:
        break;
    }
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Role selection landing page */}
      <Route
        path="/"
        element={
          <AuthRedirect>
            <RoleSelect />
          </AuthRedirect>
        }
      />

      {/* Role-specific login routes */}
      <Route
        path="/login/student"
        element={
          <AuthRedirect>
            <StudentLogin />
          </AuthRedirect>
        }
      />
      <Route
        path="/login/faculty"
        element={
          <AuthRedirect>
            <FacultyLogin />
          </AuthRedirect>
        }
      />
      <Route
        path="/login/admin"
        element={
          <AuthRedirect>
            <AdminLogin />
          </AuthRedirect>
        }
      />

      {/* Old /login redirects to role select */}
      <Route path="/login" element={<Navigate to="/" replace />} />

      {/* Register */}
      <Route
        path="/register"
        element={
          <AuthRedirect>
            <Register />
          </AuthRedirect>
        }
      />

      {/* Protected routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
