import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const getHomeRouteForRole = (role) => {
  if (role === "agent") return "/agent";
  if (role === "customer") return "/my-parcels";
  return "/login";
};

export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return children;
}
