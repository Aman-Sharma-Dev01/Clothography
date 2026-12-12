import { useSearchParams } from "react-router-dom";
import { sendInquiry } from "../../services/services";
import { useEffect, useState, memo } from "react";
import { FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import "./ContactUs.css";

const ContactUs = memo(() => {
  const [query] = useSearchParams();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: (query.get("subject") || "").slice(0, 160),
    message: "",
  });
  useEffect(() => {
    setFormData((prev) => ({ ...prev, subject: (query.get("subject") || "").slice(0, 160) }));
  }, [query]);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const handleChange = (e) => {
    const { name, value } = e.target;
    setIsSubmitted(false);
    setError("");
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await sendInquiry(formData);
      if (!data.success) throw new Error(data.message);
      setIsSubmitted(true);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Your inquiry could not be sent. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <div className="luxury-contact-page">
      <header className="contact-editorial-header">
        <span className="contact-eyebrow">CLIENT SERVICES</span>
        <h1 className="contact-title">Concierge & Inquiries</h1>
        <p className="contact-subline">
          Our client advisors are at your service for sizing consultations, bespoke inquiries, and order assistance.
        </p>
      </header>

      <div className="contact-main-grid">
        {/* Concierge Info */}
        <div className="concierge-info-card">
          <h2 className="concierge-subheading">Atelier Directory</h2>
          <p className="concierge-desc">
            Connect with our dedicated client services team Monday through Saturday, 9am — 7pm EST.
          </p>

          <div className="concierge-touchpoints">
            <div className="touchpoint-row">
              <FiMapPin className="touchpoint-icon" />
              <div>
                <h6>Flagship Atelier</h6>
                <p>448 West Broadway, Soho, New York, NY 10012</p>
              </div>
            </div>

            <div className="touchpoint-row">
              <FiMail className="touchpoint-icon" />
              <div>
                <h6>Client Concierge</h6>
                <a href="mailto:concierge@clothography.com">concierge@clothography.com</a>
              </div>
            </div>

            <div className="touchpoint-row">
              <FiPhone className="touchpoint-icon" />
              <div>
                <h6>Direct Telephone</h6>
                <a href="tel:+18008407691">+1 (800) 840-ROW1</a>
              </div>
            </div>
          </div>

          <div className="concierge-hours-box">
            <h6>Advisory Hours</h6>
            <p>Monday — Friday: 9:00 — 19:00 EST</p>
            <p>Saturday: 10:00 — 18:00 EST</p>
            <p>Sunday: Closed for atelier archival research</p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="contact-form-pane">
          <h2 className="concierge-subheading">Write to the concierge</h2>
          <p className="concierge-desc">
            Include your order tracking ID if your question is about a purchase.
          </p>

          <form onSubmit={handleSubmit} className="concierge-form">
            <div className="form-double-row">
              <div className="form-unit">
                <label htmlFor="name">Full Name</label>
                <input
                  type="text"
                  id="name"
                  name="name" maxLength={100} disabled={busy}
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-unit">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email" maxLength={254} disabled={busy}
                  placeholder="name@domain.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-unit">
              <label htmlFor="subject">Nature of Inquiry</label>
              <input
                type="text"
                id="subject"
                name="subject" maxLength={160} disabled={busy}
                placeholder="Order consultation, styling, bespoke tailoring..."
                value={formData.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-unit">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message" maxLength={4000} disabled={busy}
                rows="6"
                placeholder="Detail your request or inquiry..."
                value={formData.message}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" disabled={busy} className="contact-submit-btn">
              {busy ? "Sending…" : "Send inquiry"}
            </button>

            {error && <p role="alert">{error}</p>}
            {isSubmitted && (
              <div role="status" className="contact-confirmation-msg">
                Your inquiry has been received.
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
});

export default ContactUs;
