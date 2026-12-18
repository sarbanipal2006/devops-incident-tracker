import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

export default function Auth({ mode }) {
  const isLogin = mode === "login";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!isLogin) await api.post("/auth/register", form);
      const { data } = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("name", data.name);
      localStorage.setItem("role", data.role);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Cannot reach the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <h2>{isLogin ? "Login" : "Create account"}</h2>
      {!isLogin && (
        <input name="name" placeholder="Name" value={form.name} onChange={change} required />
      )}
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
      <input name="password" type="password" placeholder="Password (6+ characters)" value={form.password} onChange={change} required />
      {error && <p className="error">{error}</p>}
      <button disabled={loading}>{loading ? "Please wait..." : isLogin ? "Login" : "Register"}</button>
      <p>
        {isLogin ? (
          <>New here? <Link to="/register">Register</Link></>
        ) : (
          <>Already have an account? <Link to="/login">Login</Link></>
        )}
      </p>
    </form>
  );
}