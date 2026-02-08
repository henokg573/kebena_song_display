// controllers/authController-simple.js - COMPLETE SIMPLE VERSION
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "kebena-church-secret-key-simple";
const JWT_EXPIRES_IN = "30d";

/**
 * Login user - SUPER SIMPLE (NO DATABASE, NO BCRYPT)
 */
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    console.log(`🔐 Login attempt: ${username}`);

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    // SIMPLE DEMO CREDENTIALS - NO DATABASE
    const validCredentials = {
      admin: {
        password: "admin123",
        role: "admin",
        name: "System Administrator",
      },
      user: { password: "user123", role: "user", name: "Regular User" },
      demo: { password: "demo123", role: "user", name: "Demo User" },
    };

    // Check if user exists
    const userInfo = validCredentials[username];

    if (!userInfo) {
      console.log(`❌ User not found: ${username}`);
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
        hint: "Try: admin, user, or demo",
      });
    }

    // Check password (simple string comparison)
    if (password !== userInfo.password) {
      console.log(`❌ Wrong password for: ${username}`);
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
        hint: `Password should be: ${userInfo.password}`,
      });
    }

    // Create JWT token
    const token = jwt.sign(
      {
        id: username === "admin" ? 1 : username === "user" ? 2 : 3,
        username: username,
        role: userInfo.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    console.log(`✅ Login successful: ${username} (${userInfo.role})`);

    // Return success response
    res.json({
      success: true,
      message: "Login successful",
      token: token,
      user: {
        id: username === "admin" ? 1 : username === "user" ? 2 : 3,
        username: username,
        full_name: userInfo.name,
        email: `${username}@kebenasda.org`,
        role: userInfo.role,
        created_at: new Date().toISOString(),
        is_active: true,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

/**
 * Get current user profile
 */
exports.getProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const userInfo = {
      admin: { name: "System Administrator", role: "admin" },
      user: { name: "Regular User", role: "user" },
      demo: { name: "Demo User", role: "user" },
    };

    const info = userInfo[req.user.username] || { name: "User", role: "user" };

    res.json({
      success: true,
      user: {
        id: req.user.id || 1,
        username: req.user.username,
        full_name: info.name,
        email: `${req.user.username}@kebenasda.org`,
        role: info.role,
        created_at: new Date().toISOString(),
        is_active: true,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Stub implementations for other methods
exports.register = async (req, res) => {
  res.status(501).json({
    success: false,
    message: "Registration disabled in simple demo mode",
  });
};

exports.changePassword = async (req, res) => {
  res.status(501).json({
    success: false,
    message: "Change password disabled in simple demo mode",
  });
};

exports.getAllUsers = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const users = [
      {
        id: 1,
        username: "admin",
        full_name: "System Administrator",
        email: "admin@kebenasda.org",
        role: "admin",
        created_at: new Date().toISOString(),
        is_active: true,
      },
      {
        id: 2,
        username: "user",
        full_name: "Regular User",
        email: "user@kebenasda.org",
        role: "user",
        created_at: new Date().toISOString(),
        is_active: true,
      },
      {
        id: 3,
        username: "demo",
        full_name: "Demo User",
        email: "demo@kebenasda.org",
        role: "user",
        created_at: new Date().toISOString(),
        is_active: true,
      },
    ];

    res.json({
      success: true,
      count: users.length,
      users: users,
    });
  } catch (error) {
    console.error("Get all users error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

exports.updateUser = async (req, res) => {
  res.status(501).json({
    success: false,
    message: "Update user disabled in simple demo mode",
  });
};

exports.deleteUser = async (req, res) => {
  res.status(501).json({
    success: false,
    message: "Delete user disabled in simple demo mode",
  });
};

exports.resetUserPassword = async (req, res) => {
  res.status(501).json({
    success: false,
    message: "Reset password disabled in simple demo mode",
  });
};
