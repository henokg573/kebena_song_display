// src/api/api.ts - UPDATED VERSION
const API_URL = "http://localhost:5000/api";

// Helper to get auth token
const getAuthToken = () => {
  const token = localStorage.getItem("auth_token");
  console.log(
    "🔑 getAuthToken() returned:",
    token ? `✅ ${token.substring(0, 20)}...` : "❌ null"
  );
  return token;
};

// Helper function for API calls
async function apiCall(endpoint: string, options: any = {}) {
  console.log(`🌐 apiCall() for endpoint: ${endpoint}`);

  const headers: any = {
    ...options.headers,
  };

  // Add auth token if not skipped
  const token = getAuthToken();
  console.log(`🔑 Token available for request: ${token ? "YES" : "NO"}`);

  if (token && !options.skipAuth) {
    headers["Authorization"] = `Bearer ${token}`;
    console.log("📤 Added Authorization header to request");
  } else if (!options.skipAuth) {
    console.warn("⚠️ No token available for authenticated endpoint");
  }

  // Don't set Content-Type for FormData (multipart)
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  // Add CORS mode for fetch
  const fetchOptions: any = {
    ...options,
    headers,
    mode: "cors",
    credentials: "include",
  };

  // Remove undefined body
  if (options.body === undefined) {
    delete fetchOptions.body;
  }

  console.log("📨 Request headers:", headers);
  console.log("📨 Full fetch options:", {
    ...fetchOptions,
    headers: {
      ...headers,
      Authorization: headers.Authorization ? "Bearer ***" : "None",
    },
  });

  try {
    const response = await fetch(`${API_URL}${endpoint}`, fetchOptions);

    console.log(
      `📥 Response status: ${response.status} ${response.statusText}`
    );
    console.log(
      `📥 Response headers:`,
      Object.fromEntries(response.headers.entries())
    );

    // Check if response is OK
    if (!response.ok) {
      // Handle 401 Unauthorized
      if (response.status === 401) {
        console.log("⚠️ 401 Unauthorized - Token might be invalid or expired");
        // Clear invalid token
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user");
        throw new Error("Access denied. No token provided.");
      }

      // Try to get error message from response
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
        console.log("📥 Error response data:", errorData);
      } catch (e) {
        // Couldn't parse JSON error
        console.log("📥 Could not parse error response as JSON");
      }
      throw new Error(errorMessage);
    }

    // Parse response as JSON
    const data = await response.json();
    console.log("📥 Success response data:", data);
    return data;
  } catch (error: any) {
    console.error("❌ API Call Error:", error);
    // Check if it's a network error
    if (error.message === "Failed to fetch" || error.name === "TypeError") {
      throw new Error(
        "Cannot connect to backend server. Please ensure the backend is running at http://localhost:5000"
      );
    }
    throw error;
  }
}

// Auth API
export const authAPI = {
  async login(username: string, password: string) {
    console.log(`🔐 authAPI.login() called for user: ${username}`);

    const data = await apiCall("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
      skipAuth: true,
    });

    if (data.token) {
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      console.log("✅ Login successful, token saved to localStorage");
    } else {
      console.warn("⚠️ Login response did not contain token:", data);
    }

    return data;
  },

  async register(userData: any) {
    const data = await apiCall("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
      skipAuth: true,
    });

    if (data.token) {
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
    }

    return data;
  },

  logout() {
    console.log("👋 Logging out, clearing localStorage");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
  },

  async getProfile() {
    console.log("👤 Getting user profile");
    return await apiCall("/auth/me");
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return await apiCall("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const token = localStorage.getItem("auth_token");
    const hasToken = !!token;
    console.log(`🔍 authAPI.isAuthenticated(): ${hasToken ? "YES" : "NO"}`);
    return hasToken;
  },

  // Get current user
  getCurrentUser() {
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    console.log(`👤 authAPI.getCurrentUser():`, user);
    return user;
  },
};

// Song API
export const songAPI = {
  async getAllSongs(params: any = {}) {
    console.log("🎵 songAPI.getAllSongs() called");
    try {
      const query = new URLSearchParams(params).toString();
      const data = await apiCall(`/songs${query ? "?" + query : ""}`);
      // Return songs array if response has success structure
      return data.success ? data.songs || [] : data;
    } catch (error) {
      console.error("❌ Error fetching songs:", error);
      throw error;
    }
  },

  async getSongById(id: number) {
    const data = await apiCall(`/songs/${id}`);
    return data.success ? data.song || data : data;
  },

  async createSong(songData: any) {
    return await apiCall("/songs", {
      method: "POST",
      body: JSON.stringify(songData),
    });
  },

  async uploadFile(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const token = getAuthToken();
    console.log("📤 Uploading file with token:", token ? "YES" : "NO");

    try {
      const response = await fetch(`${API_URL}/songs/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "File upload failed");
      }

      return data;
    } catch (error: any) {
      // Check if it's a network error (backend not running)
      if (error.message === "Failed to fetch" || error.name === "TypeError") {
        throw new Error(
          "Cannot connect to backend server. Please ensure the backend is running at http://localhost:5000"
        );
      }
      throw error;
    }
  },

  async createFromFile(songData: any) {
    return await apiCall("/songs/from-file", {
      method: "POST",
      body: JSON.stringify(songData),
    });
  },

  async updateSong(id: number, updates: any) {
    return await apiCall(`/songs/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  },

  async deleteSong(id: number) {
    return await apiCall(`/songs/${id}`, {
      method: "DELETE",
    });
  },

  async getStats() {
    const data = await apiCall("/songs/stats");
    return data.success ? data.stats || data : data;
  },

  async scanUploads() {
    console.log("🔍 songAPI.scanUploads() called");
    try {
      const data = await apiCall("/songs/scan-uploads");
      console.log("✅ Scan uploads successful:", data);
      return data;
    } catch (error: any) {
      console.error("❌ Scan uploads failed:", error);
      throw error;
    }
  },

  async processUploadFile(filename: string) {
    return await apiCall("/songs/process-upload", {
      method: "POST",
      body: JSON.stringify({ filename }),
    });
  },
};

// Settings API
export const settingsAPI = {
  async getSettings() {
    return await apiCall("/settings");
  },

  async updateSetting(key: string, value: string) {
    return await apiCall("/settings", {
      method: "PUT",
      body: JSON.stringify({ key, value }),
    });
  },
};

// Health check API
export const healthAPI = {
  async checkBackend() {
    try {
      const response = await fetch("http://localhost:5000/health");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      throw new Error(
        "Backend is not reachable. Please start the backend server."
      );
    }
  },

  async checkDatabase() {
    return await apiCall("/songs?limit=1");
  },
};

export default {
  auth: authAPI,
  songs: songAPI,
  settings: settingsAPI,
  health: healthAPI,
};
