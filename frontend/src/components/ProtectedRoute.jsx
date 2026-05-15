import React from "react";
import { Navigate } from "react-router-dom";
import { getStoredUser } from "../api";
import { dashboardPath } from "../roleUtils";

export default function ProtectedRoute({ roles, children }) {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={dashboardPath(user.role)} replace />;
  return children;
}