import { useCallback, useEffect, useState } from "react";
import api from "../api";

const SEVERITIES = ["Low", "Medium", "High", "Critical"];
const STATUSES = ["Open", "In Progress", "Resolved"];
const message = (err) => err.response?.data?.message || "Something went wrong";

const myId = (() => {
  try {
    return JSON.parse(atob(localStorage.getItem("token").split(".")[1])).id;
  } catch {
    return null;
  }
})();

export default function Incidents() {
  const isAdmin = localStorage.getItem("role") === "Admin";
  const [stats, setStats] = useState({});
  const [data, setData] = useState({ items: [], page: 1, pages: 1 });
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "", severity: "" });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ title: "", description: "", severity: "Low" });
  const [openId, setOpenId] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [list, st] = await Promise.all([
        api.get("/incidents", { params: { ...filters, page } }),
        api.get("/incidents/stats"),
      ]);
      setData(list.data);
      setStats(st.data);
    } catch (err) {
      setError(message(err));
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isAdmin) {
      api.get("/incidents/users").then((r) => setUsers(r.data)).catch(() => {});
    }
  }, [isAdmin]);

  const setFilter = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1);
  };

  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/incidents", form);
      setForm({ title: "", description: "", severity: "Low" });
      setPage(1);
      load();
    } catch (err) {
      setError(message(err));
    }
  };

  const fetchDetails = async (id) => {
    const res = await api.get(`/incidents/${id}`);
    setOpenId(id);
    setDetails(res.data);
  };

  const toggle = async (id) => {
    if (openId === id) {
      setOpenId(null);
      setDetails(null);
      return;
    }
    try {
      await fetchDetails(id);
    } catch (err) {
      setError(message(err));
    }
  };

  const update = async (id, changes) => {
    setError("");
    try {
      await api.put(`/incidents/${id}`, changes);
      await load();
      if (openId === id) await fetchDetails(id);
    } catch (err) {
      setError(message(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this incident?")) return;
    try {
      await api.delete(`/incidents/${id}`);
      load();
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <>
      <section className="stats">
        <div className="card"><b>{stats.total ?? 0}</b><span>Total</span></div>
        <div className="card"><b>{stats.open ?? 0}</b><span>Open</span></div>
        <div className="card"><b>{stats.critical ?? 0}</b><span>Critical (unresolved)</span></div>
        <div className="card"><b>{stats.avgHours ?? 0}h</b><span>Avg. resolution time</span></div>
      </section>

      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={create}>
        <h3>Report an incident</h3>
        <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea placeholder="What happened?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <div className="row gap">
          <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button>Create</button>
        </div>
      </form>

      <div className="row gap filters">
        <input name="search" placeholder="Search by title" value={filters.search} onChange={setFilter} />
        <select name="status" value={filters.status} onChange={setFilter}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select name="severity" value={filters.severity} onChange={setFilter}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {data.items.length === 0 && <p>No incidents found.</p>}

      {data.items.map((i) => {
        const canEdit = isAdmin || i.assignedTo?._id === myId;
        return (
          <div className="card" key={i._id}>
            <div className="row">
              <h3>{i.title}</h3>
              <span className={`badge ${i.severity}`}>{i.severity}</span>
            </div>
            <p>{i.description}</p>
            <div className="row gap">
              <label>
                Status{" "}
                <select value={i.status} disabled={!canEdit} onChange={(e) => update(i._id, { status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              {isAdmin ? (
                <label>
                  Assigned to{" "}
                  <select value={i.assignedTo?._id || ""} onChange={(e) => update(i._id, { assignedTo: e.target.value })}>
                    <option value="">Unassigned</option>
                    {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                  </select>
                </label>
              ) : (
                <span>Assigned to: {i.assignedTo?.name || "Nobody"}</span>
              )}
              <button onClick={() => toggle(i._id)}>{openId === i._id ? "Hide history" : "History"}</button>
              {isAdmin && <button className="danger" onClick={() => remove(i._id)}>Delete</button>}
            </div>
            {openId === i._id && details && (
              <ul className="history">
                {details.history.map((h) => (
                  <li key={h._id}>
                    {h.action} by {h.by?.name || "unknown"} on {new Date(h.at).toLocaleString()}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      <div className="row gap pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {data.page} of {data.pages || 1}</span>
        <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}