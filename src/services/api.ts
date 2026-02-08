import { Song, User } from "../types";

const API_BASE_URL = "http://localhost:5000/api";

// Auth API
export const authAPI = {
  async login(username: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Login failed");
    }

    const data = await response.json();

    if (data.token) {
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("current_user", JSON.stringify(data.user));
    }

    return data;
  },

  logout() {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("current_user");
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem("current_user");
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem("auth_token");
  },

  getToken(): string | null {
    return localStorage.getItem("auth_token");
  },
};

// Song API
export const songAPI = {
  async getAllSongs() {
    const token = authAPI.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/songs`, { headers });

    if (!response.ok) {
      throw new Error(`Failed to fetch songs: ${response.statusText}`);
    }

    const data = await response.json();
    return data.songs || [];
  },

  async getSongById(id: number) {
    const token = authAPI.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/songs/${id}`, { headers });

    if (!response.ok) {
      throw new Error(`Failed to fetch song: ${response.statusText}`);
    }

    const data = await response.json();
    return data.song;
  },

  async createSong(songData: Omit<Song, "id">) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const response = await fetch(`${API_BASE_URL}/songs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(songData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to create song");
    }

    return await response.json();
  },

  async updateSong(id: number, songData: Partial<Song>) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const response = await fetch(`${API_BASE_URL}/songs/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(songData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to update song");
    }

    return await response.json();
  },

  async deleteSong(id: number) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const response = await fetch(`${API_BASE_URL}/songs/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to delete song");
    }

    return await response.json();
  },

  async uploadFile(file: File) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE_URL}/songs/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to upload file");
    }

    return await response.json();
  },

  async scanUploads() {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const response = await fetch(`${API_BASE_URL}/songs/scan-uploads`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to scan uploads");
    }

    return await response.json();
  },

  async processUploadFile(filename: string) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const response = await fetch(`${API_BASE_URL}/songs/process-upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ filename }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to process file");
    }

    return await response.json();
  },

  async uploadBackgroundImage(file: File) {
    const token = authAPI.getToken();
    if (!token) throw new Error("Authentication required");

    const formData = new FormData();
    formData.append("background", file);

    const response = await fetch(`${API_BASE_URL}/songs/upload-background`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to upload background");
    }

    return await response.json();
  },
};
