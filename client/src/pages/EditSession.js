
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";

function EditSession() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    subject: "",
    topic: "",
    studyDate: "",
    duration: "",
    reminderTime: "",
    status: "Pending",
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const loadSession = async () => {
      try {
        const sessions = await apiRequest(
          "/api/sessions",
          "GET",
          null,
          token
        );

        const session = sessions.find((item) => item._id === id);

        if (!session) {
          setMessage("Session not found");
          return;
        }

        setForm({
          subject: session.subject,
          topic: session.topic,
          studyDate: new Date(session.studyDate).toISOString().split("T")[0],
          duration: session.duration,
          reminderTime: session.reminderTime,
          status: session.status,
        });
      } catch (err) {
        setMessage(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [id, token, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (!form.subject.trim()) newErrors.subject = "Subject is required";
    if (!form.topic.trim()) newErrors.topic = "Topic is required";
    if (!form.studyDate) newErrors.studyDate = "Study date is required";
    if (!form.duration || Number(form.duration) <= 0) {
      newErrors.duration = "Duration must be greater than 0";
    }
    if (!form.reminderTime) {
      newErrors.reminderTime = "Reminder time is required";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      await apiRequest(
        `/api/sessions/${id}`,
        "PUT",
        { ...form, duration: Number(form.duration) },
        token
      );

      navigate("/dashboard");
    } catch (err) {
      setMessage(err.message);
    }
  };

  if (loading) return <p>Loading session...</p>;

  return (
    <div className="form-container">
      <h2>Edit Study Session</h2>

      <form onSubmit={handleSubmit}>
        <label>Subject</label>
        <input name="subject" value={form.subject} onChange={handleChange} />
        {errors.subject && <span>{errors.subject}</span>}

        <label>Topic</label>
        <input name="topic" value={form.topic} onChange={handleChange} />
        {errors.topic && <span>{errors.topic}</span>}

        <label>Study Date</label>
        <input
          type="date"
          name="studyDate"
          value={form.studyDate}
          onChange={handleChange}
        />
        {errors.studyDate && <span>{errors.studyDate}</span>}

        <label>Duration (Minutes)</label>
        <input
          type="number"
          min="1"
          name="duration"
          value={form.duration}
          onChange={handleChange}
        />
        {errors.duration && <span>{errors.duration}</span>}

        <label>Reminder Time</label>
        <input
          type="time"
          name="reminderTime"
          value={form.reminderTime}
          onChange={handleChange}
        />
        {errors.reminderTime && <span>{errors.reminderTime}</span>}

        <label>Status</label>
        <select name="status" value={form.status} onChange={handleChange}>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
        </select>

        {message && <p>{message}</p>}

        <button type="submit">Update Session</button>
      </form>

      <button type="button" onClick={() => navigate("/dashboard")}>
        Back to Dashboard
      </button>
    </div>
  );
}

export default EditSession;
