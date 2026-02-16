const express = require("express");
const cors = require("cors");
const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true,
  })
);

app.use(express.json());

// Simple health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Backend is running" });
});

// Public test endpoint
app.get("/api/public-test", (req, res) => {
  res.json({ message: "Public API test successful" });
});

// Simple auth endpoint (NO DATABASE NEEDED)
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;

  console.log("Login attempt:", { username, password });

  // Accept any admin login for testing
  if (username === "admin" && password === "admin123") {
    console.log("Login successful for admin");
    return res.json({
      success: true,
      token: "dummy-token-12345",
      user: {
        username: "admin",
        role: "admin",
      },
    });
  }

  // Accept any user login
  if (username === "user" && password === "user123") {
    console.log("Login successful for user");
    return res.json({
      success: true,
      token: "dummy-token-67890",
      user: {
        username: "user",
        role: "user",
      },
    });
  }

  console.log("Login failed");
  res.status(401).json({
    success: false,
    message: "Invalid credentials. Try: admin/admin123 or user/user123",
  });
});

// Songs endpoint (NO DATABASE NEEDED)
app.get("/api/songs", (req, res) => {
  const sampleSongs = [
    {
      id: 1,
      song_number: "1",
      title: "Holy, Holy, Holy",
      amharic_title: "ቅዱስ, ቅዱስ, ቅዱስ",
      lyrics: "Holy, holy, holy! Lord God Almighty!",
      category: "Worship",
    },
    {
      id: 2,
      song_number: "2",
      title: "Amazing Grace",
      amharic_title: "ድንቅ ጸጋ",
      lyrics: "Amazing grace! How sweet the sound",
      category: "Hymn",
    },
  ];

  res.json({
    success: true,
    songs: sampleSongs,
  });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Quick Backend running on http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
  console.log(
    `✅ Login endpoint: POST http://localhost:${PORT}/api/auth/login`
  );
  console.log(`✅ Test credentials:`);
  console.log(`   - Username: admin, Password: admin123`);
  console.log(`   - Username: user, Password: user123`);
});
