const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const app = express();

app.use(express.json());
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

// User model
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { type: String, required: true }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

// Study session model
const studySchema = new mongoose.Schema({
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  studyDate: { type: String, required: true },
  duration: { type: Number, required: true, min: 1 },
  reminderTime: { type: String, required: true },
  status: {
    type: String,
    enum: ["Pending", "Completed"],
    default: "Pending"
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

const StudySession = mongoose.model("StudySession", studySchema);

// Login sessions
const logins = new Map();
const oneDay = 24 * 60 * 60 * 1000;

app.use((req, res, next) => {
  const cookies = (req.headers.cookie || "").split(";");
  const cookie = cookies.map(c => c.trim())
    .find(c => c.startsWith("sessionId="));

  if (cookie) {
    const id = cookie.slice("sessionId=".length);
    const login = logins.get(id);

    if (login && login.expiry > Date.now()) {
      req.userId = login.userId;
      req.sessionId = id;
    } else {
      logins.delete(id);
    }
  }
  next();
});

function auth(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ message: "Please login first" });
  }
  next();
}

app.get("/", (req, res) => {
  res.json({ message: "Smart Study Planner is running" });
});

// Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        message: "Enter name, email and password (minimum 8 characters)"
      });
    }

    const userEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: userEmail });

    if (user) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);

    await User.create({
      name: name.trim(),
      email: userEmail,
      password: hash
    });

    res.status(201).json({ message: "Registration successful" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Enter email and password" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const sessionId = crypto.randomBytes(32).toString("hex");

    logins.set(sessionId, {
      userId: user._id,
      expiry: Date.now() + oneDay
    });

    res.cookie("sessionId", sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: oneDay
    });

    res.json({
      message: "Login successful",
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Logout
app.post("/api/auth/logout", (req, res) => {
  logins.delete(req.sessionId);
  res.clearCookie("sessionId", { httpOnly: true, sameSite: "lax" });
  res.json({ message: "Logout successful" });
});

// Add session
app.post("/api/sessions", auth, async (req, res) => {
  try {
    const { subject, topic, studyDate, duration, reminderTime, status } = req.body;

    const session = await StudySession.create({
      subject, topic, studyDate, duration, reminderTime, status,
      user: req.userId
    });

    res.status(201).json(session);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all sessions
app.get("/api/sessions", auth, async (req, res) => {
  try {
    const sessions = await StudySession.find({ user: req.userId })
      .sort({ studyDate: 1, reminderTime: 1 });

    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get one session
app.get("/api/sessions/:id", auth, async (req, res) => {
  try {
    const session = await StudySession.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    res.json(session);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update session
app.put("/api/sessions/:id", auth, async (req, res) => {
  try {
    const fields = [
      "subject", "topic", "studyDate", "duration", "reminderTime", "status"
    ];
    const updates = {};

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    res.json(session);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete session
app.delete("/api/sessions/:id", auth, async (req, res) => {
  try {
    const session = await StudySession.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    res.json({ message: "Session deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// MongoDB connection
const PORT = 5000;
const MONGO_URI = "mongodb://127.0.0.1:27017/smart-study-planner";

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");
    app.listen(PORT, () => {
      console.log("Server running on port " + PORT);
    });
  })
  .catch(error => {
    console.log("MongoDB connection failed:", error.message);
  });