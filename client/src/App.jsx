import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Auth from "./pages/Auth.jsx";
import Incidents from "./pages/Incidents.jsx";

function Protected({ children }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

export default function App() {
  const navigate = useNavigate();
  const loggedIn = Boolean(localStorage.getItem("token"));

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <>
      {loggedIn && (
        <header className="topbar">
          <strong>DevOps Incident Tracker</strong>
          <span>
            {localStorage.getItem("name")} ({localStorage.getItem("role")}){" "}
            <button onClick={logout}>Logout</button>
          </span>
        </header>
      )}
      <main>
        <Routes>
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/" element={<Protected><Incidents /></Protected>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}