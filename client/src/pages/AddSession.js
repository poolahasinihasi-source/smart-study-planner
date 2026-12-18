
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";

function AddSession() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    subject: "",
    topic: "",
    studyDate: "",
    duration: "",
    reminderTime: "",
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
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
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!validateForm()) return;

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);

    try {
      await apiRequest("/api/sessions", "POST", {
        ...form,
        duration: Number(form.duration),
      }, token);

      setMessage("Study session added successfully!");

      setTimeout(() => navigate("/dashboard"), 1000);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2>Add Study Session</h2>

      <form onSubmit={handleSubmit}>
        <label>Subject</label>
        <input
          name="subject"
          value={form.subject}
          onChange={handleChange}
          placeholder="Enter subject"
        />
        {errors.subject && <span>{errors.subject}</span>}

        <label>Topic</label>
        <input
          name="topic"
          value={form.topic}
          onChange={handleChange}
          placeholder="Enter topic"
        />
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
          name="duration"
          min="1"
          value={form.duration}
          onChange={handleChange}
          placeholder="Enter duration"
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

        {message && <p>{message}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Add Session"}
        </button>
      </form>

      <button type="button" onClick={() => navigate("/dashboard")}>
        Back to Dashboard
      </button>
    </div>
  );
}

export default AddSession;
