import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { StoreContext } from "../../components/Context/StoreContext";
import { Navigate, useNavigate } from "react-router-dom";
import { adminSignup } from "../../services/services";
import { useState, useContext } from "react";
import "../LoginSignup/LoginSignup.css";
import "./AdminSignup.css";
import { toast } from "react-toastify";

const AdminSignup = () => {
  const { token, setUser, authChecked } = useContext(StoreContext);
  const [formData, setFormData] = useState({
    token: "",
    secret: "",
  });
  const [busy, setBusy] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      toast.info("You must be logged in.");
      return navigate("/login");
    }

    const form = e.target;

    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      return;
    }

    if (busy) return;
    setBusy(true);
    try {
      const { data } = await adminSignup(token, formData);
      if (!data.success) throw new Error(data.message);
      setUser(data.user);
      toast.success("Admin access enabled.");
      navigate("/admin");
    } catch (error) {
      toast.error(error.message || "Could not enable admin access.");
    } finally { setBusy(false); }

  };

  const togglePasswordVisibility = () => {
    setShowToken(!showToken);
  };

  if (authChecked && !token) return <Navigate to="/login" state={{ from: "/adminSignup" }} replace />;

  return (
    <div className="login-signup-container">
      <div className="login-signup-card" data-aos="fade-up">
        <div className="login-header">
          <h2>Sign up for Admin</h2>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="admin-login-signup-form needs-validation"
        >
          <div
            className="login-form-group"
            data-aos="fade-down"
            data-aos-delay="200"
          >
            {/* <label htmlFor="token" className="login-form-input-label">
              <FaEnvelope />
            </label> */}
            <input
              type="password"
              id="token"
              name="token"
              placeholder="Admin token"
              className="form-control"
              value={formData.token}
              onChange={handleInputChange}
              required
            />
            <div className="invalid-feedback">Please enter admin token.</div>
          </div>

          <div
            className="login-form-group"
            data-aos="fade-down"
            data-aos-delay="200"
          >
            {/* <label htmlFor="secret" className="login-form-input-label">
              <FaLock />
            </label> */}
            <input
              type={showToken ? "text" : "password"}
              id="secret"
              name="secret"
              placeholder="Admin secret"
              className="form-control"
              value={formData.secret}
              onChange={handleInputChange}
              required
            />
            <div className="invalid-feedback">Please enter admin secret.</div>
            <button
              type="button"
              className="password-toggle"
              onClick={togglePasswordVisibility}
              aria-label={showToken ? "Hide token" : "Show token"}
            >
              {showToken ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
          <button
            type="submit"
            className="submit-btn" disabled={busy}
            data-aos="zoom-in"
            data-aos-delay="400"
          >
            Sign Up
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminSignup;
