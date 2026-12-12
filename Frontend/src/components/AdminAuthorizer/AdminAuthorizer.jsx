import { StoreContext } from "../Context/StoreContext";
import { Navigate, useLocation } from "react-router-dom";
import { useContext } from "react";

const AuthLoading = () => (
  <div className="loader" role="status" aria-label="Checking admin access" />
);

const AdminAuthorizer = ({ children }) => {
  const { token, user, authChecked } = useContext(StoreContext);

  const location = useLocation();
  if (!authChecked) return <AuthLoading />;
  if (!token || !user?._id) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user?.role !== "Admin") return <Navigate to="/" replace />;

  return children;
};

export default AdminAuthorizer;