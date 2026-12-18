
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";

function Dashboard() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");
  const name = localStorage.getItem("name");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const loadSessions = async () => {
      try {
        const data = await apiRequest(
          "/api/sessions",
          "GET",
          null,
          token
        );
        setSessions(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, [token, navigate]);

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const nowMinutes = today.getHours() * 60 + today.getMinutes();

  const getSessionDate = (session) => {
    const date = new Date(session.studyDate);

    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0"),
    ].join("-");
  };

  const getReminderMinutes = (session) => {
    const [hours, minutes] = session.reminderTime
      .split(":")
      .map(Number);

    return hours * 60 + minutes;
  };

  const completed = sessions.filter(
    (session) => session.status === "Completed"
  );

  const totalMinutes = completed.reduce(
    (total, session) => total + Number(session.duration),
    0
  );

  const todaySessions = sessions.filter(
    (session) => getSessionDate(session) === todayString
  );

  const dueNow = sessions.filter((session) => {
    return (
      session.status === "Pending" &&
      getSessionDate(session) === todayString &&
      getReminderMinutes(session) === nowMinutes
    );
  });

  const overdue = sessions.filter((session) => {
    return (
      session.status === "Pending" &&
      (
        getSessionDate(session) < todayString ||
        (
          getSessionDate(session) === todayString &&
          getReminderMinutes(session) < nowMinutes
        )
      )
    );
  });

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("name");
    navigate("/login");
  };

  const changeStatus = async (session) => {
    try {
      const updated = await apiRequest(
        `/api/sessions/${session._id}`,
        "PUT",
        {
          status:
            session.status === "Completed" ? "Pending" : "Completed",
        },
        token
      );

      setSessions((previous) =>
        previous.map((item) =>
          item._id === updated._id ? updated : item
        )
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteSession = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) {
      return;
    }

    try {
      await apiRequest(`/api/sessions/${id}`, "DELETE", null, token);

      setSessions((previous) =>
        previous.filter((item) => item._id !== id)
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const renderSessions = (items) => {
    if (items.length === 0) {
      return <p>No sessions found.</p>;
    }

    return items.map((session) => (
      <div className="session-card" key={session._id}>
        <h3>{session.subject}</h3>
        <p>Topic: {session.topic}</p>
        <p>Date: {getSessionDate(session)}</p>
        <p>Duration: {session.duration} minutes</p>
        <p>Reminder: {session.reminderTime}</p>
        <p>Status: {session.status}</p>

        <button onClick={() => changeStatus(session)}>
          Mark as {session.status === "Completed" ? "Pending" : "Completed"}
        </button>

        <button onClick={() => navigate(`/edit-session/${session._id}`)}>
          Edit
        </button>

        <button onClick={() => deleteSession(session._id)}>
          Delete
        </button>
      </div>
    ));
  };

  if (loading) return <p>Loading sessions...</p>;

  return (
    <div className="app">
      <h1>Welcome, {name}!</h1>

      <button onClick={logout}>Logout</button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <h2>Study Progress</h2>
      <p>Total Sessions: {sessions.length}</p>
      <p>Completed Sessions: {completed.length}</p>
      <p>Completed Study Time: {totalMinutes} minutes</p>

      <h2>Today's Sessions ({todaySessions.length})</h2>
      {renderSessions(todaySessions)}

      <h2>Due Now ({dueNow.length})</h2>
      {renderSessions(dueNow)}

      <h2>Overdue ({overdue.length})</h2>
      {renderSessions(overdue)}

      <button onClick={() => navigate("/add-session")}>
        Add Study Session
      </button>

      <h2>My Study Sessions</h2>
      {renderSessions(sessions)}
    </div>
  );
}

export default Dashboard;
