const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");
require("dotenv").config();

// Import routes
const authRoutes = require("./routes/authRoutes");
const songRoutes = require("./routes/songRoutes");

// Import database
const db = require("./config/database");

// Create Express app
const app = express();
  
// ===========================================
// MIDDLEWARE
// ===========================================

// Security headers
app.use(helmet());

// FIXED CORS CONFIGURATION - Allow frontend on port 3000
const allowedOrigins = [
  "http://localhost:3000", // Your React frontend port
  "http://localhost:5173", // Vite default port
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      if (
        allowedOrigins.indexOf(origin) !== -1 ||
        process.env.NODE_ENV === "development"
      ) {
        callback(null, true);
      } else {
        console.log("⚠️ CORS blocked for origin:", origin);
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "Origin",
      "X-Requested-With",
    ],
  })
);

// Handle preflight requests
app.options("*", cors());

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// HTTP request logger
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Rate limiting - Prevent brute force attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", limiter);

// Serve static files (uploaded files)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ===========================================
// ROUTES
// ===========================================

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Kebena Church API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    cors: {
      allowedOrigins: allowedOrigins,
      requestOrigin: req.headers.origin || "No origin header",
    },
  });
});

// Add a CORS test endpoint
app.get("/api/cors-test", (req, res) => {
  res.json({
    success: true,
    message: "CORS is working correctly!",
    timestamp: new Date().toISOString(),
    requestInfo: {
      origin: req.headers.origin || "No origin",
      method: req.method,
      path: req.path,
    },
    corsConfig: {
      allowedOrigins: allowedOrigins,
      yourOrigin: req.headers.origin,
    },
  });
});

// Add a public test endpoint (no auth required)
app.get("/api/public-test", async (req, res) => {
  try {
    // Try database connection
    const [result] = await db.query(
      "SELECT 1 as connected, NOW() as timestamp"
    );

    res.json({
      success: true,
      message: "Public endpoint is working with database",
      timestamp: new Date().toISOString(),
      database: {
        connected: result[0].connected === 1,
        time: result[0].timestamp,
      },
      request: {
        origin: req.headers.origin,
        ip: req.ip,
      },
    });
  } catch (error) {
    res.json({
      success: false,
      message: "Database connection failed",
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/songs", songRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Kebena Seventh-Day Adventist Church Song Display API",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      corsTest: "/api/cors-test",
      publicTest: "/api/public-test",
      auth: "/api/auth",
      songs: "/api/songs",
    },
    documentation: "See README.md for API documentation",
    cors: {
      allowedOrigins: allowedOrigins,
      yourOrigin: req.headers.origin || "Not specified",
    },
  });
});

// ===========================================
// ERROR HANDLING
// ===========================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found",
    path: req.path,
    method: req.method,
    availableEndpoints: {
      root: "/",
      health: "/health",
      corsTest: "/api/cors-test",
      publicTest: "/api/public-test",
      auth: "/api/auth/*",
      songs: "/api/songs/*",
    },
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);

  // Determine error status
  const status = err.status || err.statusCode || 500;

  // Determine error message
  let message = "Internal server error";
  if (process.env.NODE_ENV === "development") {
    message = err.message || message;
  } else if (status !== 500) {
    message = err.message || message;
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
      path: req.path,
      method: req.method,
    }),
  });
});

// ===========================================
// START SERVER
// ===========================================

const PORT = process.env.PORT || 5000;

// Test database connection before starting
async function startServer() {
  try {
    // Test database connection
    console.log("🔌 Testing database connection...");
    try {
      const [result] = await db.query("SELECT 1 as connected");
      console.log("✅ Database connection test passed");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError.message);
      console.log(
        "⚠️ Starting server anyway, but database features may not work"
      );
    }

    app.listen(PORT, () => {
      console.log(
        "\n═══════════════════════════════════════════════════════════"
      );
      console.log("🎵 KEBENA SEVENTH-DAY ADVENTIST CHURCH SONG DISPLAY API");
      console.log(
        "═══════════════════════════════════════════════════════════\n"
      );
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`📡 API URL: http://localhost:${PORT}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`🔍 CORS test: http://localhost:${PORT}/api/cors-test`);
      console.log(`🔍 Public test: http://localhost:${PORT}/api/public-test`);
      console.log(`📚 API Endpoints:`);
      console.log(`   - Auth: http://localhost:${PORT}/api/auth`);
      console.log(`   - Songs: http://localhost:${PORT}/api/songs`);
      console.log(
        `\n💾 Database: ${process.env.DB_NAME || "kebena_church_db"}`
      );
      console.log(`🔒 CORS Origins: ${allowedOrigins.join(", ")}`);
      console.log("\n✅ Server is ready to accept requests");
      console.log(
        "═══════════════════════════════════════════════════════════\n"
      );

      // Log startup tests
      console.log("📋 Quick tests to verify everything works:");
      console.log(`   1. Backend: http://localhost:${PORT}/`);
      console.log(`   2. CORS test: http://localhost:${PORT}/api/cors-test`);
      console.log(`   3. Public API: http://localhost:${PORT}/api/public-test`);
      console.log(`   4. Songs API: http://localhost:${PORT}/api/songs`);
      console.log("");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("❌ Unhandled Promise Rejection:", err);
  // Close server & exit process
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("❌ Uncaught Exception:", err);
  process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("\n📴 SIGTERM received. Shutting down gracefully...");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("\n📴 SIGINT received. Shutting down gracefully...");
  process.exit(0);
});

module.exports = app;
