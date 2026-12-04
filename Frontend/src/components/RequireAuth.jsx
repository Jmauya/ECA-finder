import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

// Wrap a page in <RequireAuth> to keep out people who are not logged in.
// <RequireAuth role="club_admin"> also keeps out students.
export default function RequireAuth({ role, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) {
    return <p role="alert" className="error">Only club admins can open this page.</p>;
  }
  return children;
} 

