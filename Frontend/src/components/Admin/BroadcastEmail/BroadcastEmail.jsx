import { useContext, useEffect, useState } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { getAudience, sendBroadcast } from "../../../services/services";
import { toast } from "react-toastify";

export default function BroadcastPage() {
  const { token } = useContext(StoreContext);
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [audienceStatus, setAudienceStatus] = useState(null);
  const [audienceError, setAudienceError] = useState("");
  const [checkingAudience, setCheckingAudience] = useState(true);
  const [statusRefresh, setStatusRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setCheckingAudience(true);
    setAudienceError("");

    getAudience(token)
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || "Could not check broadcast setup.");
        if (active) setAudienceStatus(data);
      })
      .catch((error) => {
        if (active) {
          setAudienceStatus(null);
          setAudienceError(
            error.response?.data?.message ||
              error.message ||
              "Could not check broadcast setup."
          );
        }
      })
      .finally(() => {
        if (active) setCheckingAudience(false);
      });

    return () => {
      active = false;
    };
  }, [token, statusRefresh]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      toast.error("Subject is required.");
      return;
    }
    if (!html.trim() && !text.trim()) {
      toast.error("Add HTML or plain-text email content.");
      return;
    }
    if (!audienceStatus?.configured) {
      toast.error("Configure the broadcast email service before sending.");
      return;
    }

    setBusy(true);
    try {
      const { data } = await sendBroadcast(token, subject, html, text);
      if (!data.success) throw new Error(data.message);
      toast.success("Broadcast email sent successfully.");
      setSubject("");
      setHtml("");
      setText("");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to send broadcast."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="adm-page">
      <header className="adm-page-header"><h1 className="adm-page-title">Promotion Broadcast</h1></header>
      <div className="adm-card" role={audienceError || (audienceStatus && !audienceStatus.configured) ? "alert" : "status"} style={{ maxWidth: "700px", margin: "0 auto 16px" }}>
        {checkingAudience ? (
          <p>Checking broadcast email setup…</p>
        ) : audienceError ? (
          <>
            <p>{audienceError}</p>
            <button type="button" className="adm-btn" onClick={() => setStatusRefresh((refresh) => refresh + 1)}>
              Retry setup check
            </button>
          </>
        ) : audienceStatus?.configured ? (
          <p>Broadcast email is ready. The Resend audience is connected and the sender is configured.</p>
        ) : (
          <>
            <p>Broadcast email is not ready. Configure the following on the backend, then check again:</p>
            <ul>
              {!audienceStatus?.apiKeyConfigured && <li>Set <code>RESEND_API_KEY</code>.</li>}
              {!audienceStatus?.senderConfigured && <li>Set <code>RESEND_FROM_EMAIL</code> to an address on a verified Resend domain (not the Resend test sender).</li>}
            </ul>
            <button type="button" className="adm-btn" onClick={() => setStatusRefresh((refresh) => refresh + 1)}>
              Check setup again
            </button>
          </>
        )}
      </div>
      <form onSubmit={handleSend} className="adm-card" style={{ maxWidth: "700px", margin: "0 auto" }}>
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Subject</label>
          <input
            type="text"
            className="adm-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Promotion subject line"
            required
          />
        </div>
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>HTML Content</label>
          <textarea
            className="adm-input"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="<h1>Promotion</h1><p>...</p>"
            rows={6}
          />
        </div>
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}>Plain Text (fallback)</label>
          <textarea
            className="adm-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Plain text version of the email"
            rows={4}
          />
        </div>
        <p style={{ marginBottom: "16px", fontSize: "13px", color: "#666" }}>
          Add HTML content, plain text, or both. The message will be sent to the connected Resend audience.
        </p>
        <button
          type="submit"
          className="adm-btn adm-btn--primary"
          disabled={busy || checkingAudience || !audienceStatus?.configured}
        >
          {checkingAudience ? "Checking setup…" : busy ? "Sending…" : "Send Broadcast"}
        </button>
      </form>
    </section>
  );
}
