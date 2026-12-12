import { useContext, useEffect, useState } from "react";
import { StoreContext } from "../Context/StoreContext";
import { getClientSubmissions } from "./AdminServices/AdminServices";

export default function ClientServices() {
  const { token } = useContext(StoreContext);
  const [list, setList] = useState("inquiries");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setResult(null);
    setError("");
    getClientSubmissions(token, list, page).then(({ data }) => {
      if (!data.success) throw new Error(data.message);
      if (active) setResult(data);
    }).catch(() => { if (active) setError("Could not load submissions."); });
    return () => { active = false; };
  }, [list, page, token, revision]);

  return <section className="adm-page">
    <header className="adm-page-header"><h1 className="adm-page-title">Client services</h1>
      <select aria-label="Submission type" className="adm-select" value={list}
        onChange={(e) => { setList(e.target.value); setPage(1); }}>
        <option value="inquiries">Contact inquiries</option><option value="subscribers">Newsletter subscribers</option>
      </select>
    </header>
    {error ? <p role="alert">{error} <button className="adm-btn" onClick={() => setRevision(revision + 1)}>Retry</button></p>
      : !result ? <p role="status">Loading…</p>
      : !result.rows.length ? <p>No {list} yet.</p>
      : <>{result.rows.map((row) => <article key={row._id} className="dashboard-card" style={{ overflowWrap: "anywhere" }}>
        {row.subject && <h2>{row.subject}</h2>}
        {row.name && <strong>{row.name} · </strong>}<a href={`mailto:${row.email}`}>{row.email}</a>
        <p><time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time></p>
        {row.message && <p style={{ whiteSpace: "pre-wrap" }}>{row.message}</p>}
      </article>)}
      {(page > 1 || result.hasNext) && <nav aria-label="Submissions pages">
        <button className="adm-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span> Page {page} </span>
        <button className="adm-btn" disabled={!result.hasNext} onClick={() => setPage(page + 1)}>Next</button>
      </nav>}</>}
  </section>;
}
