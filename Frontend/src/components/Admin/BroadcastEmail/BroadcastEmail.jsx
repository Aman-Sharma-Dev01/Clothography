import { useContext, useState } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { sendBroadcast } from "../../services/services";
import { toast } from "react-toastify";

export default function BroadcastPage() {
  const { token } = useContext(StoreContext);
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!subject) {
      toast.error("Subject is required.");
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
      toast.error(error.message || "Failed to send broadcast.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="adm-page">
      <header className="adm-page-header"><h1 className="adm-page-title">Promotion Broadcast</h1></header>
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
            required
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
          This will send a broadcast email to all customers via Resend.
        </p>
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
          {busy ? "Sending…" : "Send Broadcast"}
        </button>
      </form>
    </section>
  );
}
