import { Link } from "react-router-dom";
import { subscribe } from "../../../services/services";
import { useState, memo } from "react";
import { FiArrowRight } from "react-icons/fi";
import "./Newsletter.css";

const Newsletter = memo(() => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await subscribe(email.trim());
      if (!data.success) throw new Error(data.message);
      setSubmitted(true);
      setEmail("");
    } catch (err) {
      setError(err.response?.data?.message || "Subscription could not be saved. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <section className="luxury-newsletter-section">
      <div className="newsletter-editorial-box">
        <div className="newsletter-text-col" style={{ textAlign: "center", width: "100%", maxWidth: "600px", margin: "0 auto" }}>
          <h3 className="newsletter-editorial-heading" style={{ fontSize: "2.5rem", marginBottom: "16px" }}>
            Stay in the loop.
          </h3>
          <p className="newsletter-subtext" style={{ fontSize: "1.1rem" }}>
            Subscribe for collection updates by email.
          </p>
        </div>

        <div className="newsletter-form-col">
          <form onSubmit={handleSubmit} className="luxury-subscribe-form">
            <div className="luxury-input-wrap">
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                disabled={busy} maxLength={254}
                onChange={(e) => { setSubmitted(false); setError(""); setEmail(e.target.value); }}
                required
                aria-label="Email address"
              />
              <button type="submit" className="luxury-submit-btn" disabled={busy} aria-label="Subscribe">
                <FiArrowRight />
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            {submitted && (
              <p role="status" className="subscribe-success-msg">
                You’re subscribed to collection updates.
              </p>
            )}
            <Link className="newsletter-privacy-disclaimer" to="/privacy">How we use your email</Link>
          </form>
        </div>
      </div>
    </section>
  );
});

export default Newsletter;
