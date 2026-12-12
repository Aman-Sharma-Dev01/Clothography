import {
  getOtpForSignup,
  login,
  loginWithGoogle,
  verifyOtpAndSignup,
  forgotPassword,
  resetPassword,
} from "../../services/services";
import { StoreContext } from "../../components/Context/StoreContext";
import { useGoogleLogin } from "@react-oauth/google";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState, useContext } from "react";
import { FcGoogle } from "react-icons/fc";
import { toast } from "react-toastify";
import "./LoginSignup.css";

const LoginSignup = () => {
  const { signIn, token, user, authChecked } =
    useContext(StoreContext);
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [userData, setUserData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const [busy, setBusy] = useState(false);
  async function finishLogin(data) {
    await signIn(data);
    if (state?.from) navigate(state.from, { replace: true });
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/profile", { replace: true });
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || !e.currentTarget.reportValidity()) return;
    setBusy(true);
    try {
      if (isForgotPassword) {
        if (!resetOtpSent) {
          const { data } = await forgotPassword(userData.email);
          if (!data.success) throw new Error(data.message);
          setResetOtpSent(true);
          toast.success("Reset code sent to " + userData.email);
        } else {
          const { data } = await resetPassword(userData.email, resetOtp, newPassword);
          if (!data.success) throw new Error(data.message);
          toast.success("Password reset successful. Please login.");
          setIsForgotPassword(false);
          setResetOtpSent(false);
          setIsLogin(true);
        }
        return;
      }

      if (!isLogin && !otpSent) {
        const { data } = await getOtpForSignup(userData.email);
        if (!data.success) throw new Error(data.message);
        setOtpSent(true);
        toast.success("Verification code sent to " + userData.email);
      } else {
        const { data } = isLogin ? await login(userData) : await verifyOtpAndSignup(userData, otp);
        if (!data.success) throw new Error(data.message);
        await finishLogin(data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const toggleMode = () => {
    setOtp("");
    setOtpSent(false);
    setResetOtp("");
    setResetOtpSent(false);
    setNewPassword("");
    setIsForgotPassword(false);
    setIsLogin(!isLogin);
  };
  const togglePasswordVisibility = () => setShowPassword((prev) => !prev);
  const handleGoogleLogin = useGoogleLogin({
    flow: "auth-code",
    onSuccess: async ({ code }) => {
      setBusy(true);
      try {
        const { data } = await loginWithGoogle(code);
        if (!data.success) throw new Error(data.message);
        await finishLogin(data);
      } catch (error) { toast.error(error.message || "Google sign-in failed."); }
      finally { setBusy(false); }
    },
    onError: () => toast.error("Google sign-in failed. Please try again."),
  });

  if (!busy && authChecked && token && user?._id) return <Navigate to={state?.from || "/profile"} replace />;

  return (
    <div className="login-signup-container">
      <div className="login-signup-card" data-aos="fade-up">
        <div className="login-header">
          <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>
          <p>
            {isLogin ? "Login to your account" : "Sign up for a new account"}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="login-signup-form needs-validation"
        >
          {isForgotPassword && !resetOtpSent && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay="100"
            >
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Email Address"
                className="form-control"
                value={userData.email}
                onChange={handleInputChange}
                required
              />
              <div className="invalid-feedback">Please enter your email.</div>
            </div>
          )}
          {isForgotPassword && resetOtpSent && !newPassword && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay="100"
            >
              <input
                type="text"
                id="otp"
                name="otp"
                placeholder="Enter Reset OTP"
                className="form-control"
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value)}
                minLength={6}
                maxLength={6}
                required
              />
              <div className="invalid-feedback">Please enter OTP.</div>
            </div>
          )}
          {isForgotPassword && resetOtpSent && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay="200"
            >
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="New Password"
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                maxLength={20}
                required
              />
              <div className="invalid-feedback">Please enter new password.</div>
              <button
                type="button"
                className="password-toggle"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          )}
          {!isForgotPassword && !isLogin && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay="100"
            >
              {/* <label
                htmlFor="name"
                className="login-form-input-label form-label"
              >
                <FaUser />
              </label> */}
              <input
                type="text"
                id="name"
                name="name"
                placeholder="Full Name"
                className="form-control"
                value={userData.name}
                onChange={handleInputChange}
                minLength={3}
                required={!isLogin}
              />
              <div className="invalid-feedback">Please enter your name.</div>
            </div>
          )}

          {!isForgotPassword && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay={isLogin ? "100" : "200"}
            >
              {/* <label
                htmlFor="email"
                className="login-form-input-label form-label"
              >
                Email :
              </label> */}
              <input
                type="email"
                id="email"
                name="email"
                readOnly={otpSent}
                placeholder="Email Address"
                className="form-control"
                value={userData.email}
                onChange={handleInputChange}
                required
              />
              <div className="invalid-feedback">Please enter your email.</div>
            </div>
          )}
          {!isForgotPassword && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay={isLogin ? "200" : "300"}
            >
              {/* <label
                htmlFor="password"
                className="login-form-input-label form-label"
              >
                <FaLock />
              </label> */}
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Password"
                className="form-control"
                value={userData.password}
                onChange={handleInputChange}
                minLength={8}
                maxLength={20}
                required
              />
              <div className="invalid-feedback">Please enter your password.</div>
              <button
                type="button"
                className="password-toggle"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          )}
          {!isForgotPassword && !isLogin && otpSent && (
            <div
              className="login-form-group"
              data-aos="fade-down"
              data-aos-delay="350"
            >
              {/* <label
                htmlFor="otp"
                className="login-form-input-label form-label"
              >
                dY"' 
              </label> */}
              <input
                type="text"
                id="otp"
                name="otp"
                placeholder="Enter OTP"
                className="form-control"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                minLength={6}
                maxLength={6}
                required={!isLogin && otpSent}
              />
              <div className="invalid-feedback">Please enter OTP.</div>
            </div>
          )}
          <button
            type="submit"
            className="submit-btn" disabled={busy}
            data-aos="zoom-in"
            data-aos-delay="400"
          >
            {isForgotPassword && !resetOtpSent
              ? "Send Reset Code"
              : isForgotPassword && resetOtpSent && !newPassword
                ? "Verify OTP"
                : isForgotPassword
                  ? "Reset Password"
                  : isLogin
                    ? "Login"
                    : otpSent
                      ? "Verify OTP & Sign Up"
                      : "Get OTP for Sign Up"}
          </button>
        </form>

        <div
          className="login-signup-divider"
          data-aos="fade-in"
          data-aos-delay="500"
        >
          <span>or</span>
        </div>

        <div className="social-login" data-aos="fade-up" data-aos-delay="500">
          <button className="social-btn google" disabled={busy} onClick={handleGoogleLogin}>
            <FcGoogle />
            <span>Continue with Google</span>
          </button>
        </div>

        <div className="toggle-mode" data-aos="fade-in" data-aos-delay="500">
          <p>
            {isForgotPassword
              ? "Remember your password ? "
              : isLogin
                ? "Don't have an account ? "
                : "Already have an account ? "}
            {!isForgotPassword
              ? <button disabled={busy} onClick={toggleMode}>
                  {isLogin ? "Sign Up" : "Login"}
                </button>
              : <button disabled={busy} onClick={toggleMode}>Back to Login</button>}
          </p>
          {!isLogin && !isForgotPassword && (
            <p style={{ marginTop: "8px", fontSize: "14px", color: "#666" }}>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setIsLogin(false);
                  setOtp("");
                  setOtpSent(false);
                }}
                style={{ background: "none", border: "none", color: "#333", cursor: "pointer", textDecoration: "underline", padding: 0 }}
              >
                Forgot password?
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginSignup;
