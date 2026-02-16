import { useState, useEffect } from "react";
import { SongList } from "./components/SongList";
import { SongViewer } from "./components/SongViewer";
import { AdminPanel } from "./components/AdminPanel";
import { LoginScreen } from "./components/LoginScreen";
import { Button } from "./components/ui/button";
import { Settings, LogOut, Loader2 } from "lucide-react";
import { Song, User as UserType } from "./types";
import { toast, Toaster } from "sonner";
import churchLogo from "figma:asset/3887ae57771394e51301a4417cbc2775554606f6.png";
import { authAPI, songAPI } from "./services/api";

export default function App() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [background, setBackground] = useState<string>("#1a1a2e");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load songs from backend on component mount
  useEffect(() => {
    const loadSongs = async () => {
      try {
        console.log("🔄 Loading songs from backend...");
        const backendSongs = await songAPI.getAllSongs();
        console.log("✅ Songs loaded from backend:", backendSongs);

        // Transform backend data to frontend format
        const formattedSongs: Song[] = backendSongs.map((song: any) => ({
          id: song.id,
          number: song.number,
          category: song.category,
          titleAmharic: song.titleAmharic || song.title_amharic || "",
          titleEnglish: song.titleEnglish || song.title_english || "",
          lyrics: Array.isArray(song.lyrics) ? song.lyrics : [],
          metadata: song.metadata || {},
        }));

        setSongs(formattedSongs);
        setError(null);
      } catch (error: any) {
        console.error("❌ Failed to load songs:", error);
        setError(`Failed to load songs: ${error.message}`);
        toast.error("Could not load songs", {
          description: error.message || "Please check backend connection",
        });
      } finally {
        setLoading(false);
      }
    };

    loadSongs();
  }, []);

  // Check if user is already logged in
  useEffect(() => {
    if (authAPI.isAuthenticated()) {
      const user = authAPI.getCurrentUser();
      if (user) {
        setCurrentUser(user);
      }
    }
  }, []);

  // Show login screen if not logged in
  if (!currentUser && !loading) {
    return <LoginScreen onLogin={setCurrentUser} />;
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-amber-100">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-amber-600 mx-auto mb-4" />
          <p className="text-amber-800">Loading songs from database...</p>
          {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        </div>
      </div>
    );
  }

  const isAdmin = currentUser?.role === "admin";
  const hymnalSongs = songs.filter((song) => song.category === "hymnal");
  const localSongs = songs.filter((song) => song.category === "local");

  const handleAddSong = async (songData: Omit<Song, "id">) => {
    try {
      // Call backend API to create song
      const result = await songAPI.createSong(songData);

      if (result.success) {
        // Refresh songs list
        const updatedSongs = await songAPI.getAllSongs();
        const formattedSongs: Song[] = updatedSongs.map((song: any) => ({
          id: song.id,
          number: song.number,
          category: song.category,
          titleAmharic: song.titleAmharic || song.title_amharic || "",
          titleEnglish: song.titleEnglish || song.title_english || "",
          lyrics: Array.isArray(song.lyrics) ? song.lyrics : [],
          metadata: song.metadata || {},
        }));

        setSongs(formattedSongs);
        toast.success("Song added successfully!", {
          description: `${songData.titleEnglish} has been added to ${
            songData.category === "hymnal" ? "Hymnal" : "Local Songs"
          }`,
        });
      }
    } catch (error: any) {
      console.error("❌ Failed to add song:", error);
      toast.error("Failed to add song", {
        description: error.message || "Please try again",
      });
    }
  };

  const handleEditSong = async (id: number, updatedSong: Partial<Song>) => {
    try {
      // Call backend API to update song
      await songAPI.updateSong(id, updatedSong);

      // Refresh songs list
      const updatedSongs = await songAPI.getAllSongs();
      const formattedSongs: Song[] = updatedSongs.map((song: any) => ({
        id: song.id,
        number: song.number,
        category: song.category,
        titleAmharic: song.titleAmharic || song.title_amharic || "",
        titleEnglish: song.titleEnglish || song.title_english || "",
        lyrics: Array.isArray(song.lyrics) ? song.lyrics : [],
        metadata: song.metadata || {},
      }));

      setSongs(formattedSongs);
      toast.success("Song updated successfully!");
    } catch (error: any) {
      console.error("❌ Failed to update song:", error);
      toast.error("Failed to update song", {
        description: error.message || "Please try again",
      });
    }
  };

  const handleDeleteSong = async (id: number) => {
    try {
      // Call backend API to delete song
      await songAPI.deleteSong(id);

      // Refresh songs list
      const updatedSongs = await songAPI.getAllSongs();
      const formattedSongs: Song[] = updatedSongs.map((song: any) => ({
        id: song.id,
        number: song.number,
        category: song.category,
        titleAmharic: song.titleAmharic || song.title_amharic || "",
        titleEnglish: song.titleEnglish || song.title_english || "",
        lyrics: Array.isArray(song.lyrics) ? song.lyrics : [],
        metadata: song.metadata || {},
      }));

      setSongs(formattedSongs);
      if (selectedSong?.id === id) {
        setSelectedSong(null);
      }

      toast.success("Song deleted successfully!");
    } catch (error: any) {
      console.error("❌ Failed to delete song:", error);
      toast.error("Failed to delete song", {
        description: error.message || "Please try again",
      });
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    setCurrentUser(null);
    setSelectedSong(null);
    setShowAdminPanel(false);
  };

  return (
    <>
      <Toaster position="top-right" />
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Header */}
        <header
          className="text-white p-4 shadow-lg flex-shrink-0"
          style={{ background: "linear-gradient(to right, #865014, #E0AE3F)" }}
        >
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-4">
              <img
                src={churchLogo}
                alt="Kebena Church Logo"
                className="h-12 w-12 object-contain"
              />
              <div>
                <h1 className="text-2xl">Kebena Church Song Display</h1>
                <p className="text-sm" style={{ color: "#F6EBD8" }}>
                  የቀበና ቤተክርስትያን የመዝሙር ማሳያ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right mr-2">
                <p className="text-sm">{currentUser?.name}</p>
                <p className="text-xs" style={{ color: "#F6EBD8" }}>
                  {isAdmin ? "Administrator" : "User"}
                </p>
              </div>
              {isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAdminPanel(!showAdminPanel)}
                  className="bg-white/10 text-white border-white/50 hover:bg-white/30 hover:border-white"
                >
                  <Settings className="size-4 mr-2" />
                  Admin Panel
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="bg-white/10 text-white border-white/50 hover:bg-white/30 hover:border-white"
              >
                <LogOut className="size-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div
            className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4"
            role="alert"
          >
            <div className="flex items-center">
              <div className="py-1">
                <svg
                  className="fill-current h-6 w-6 text-red-500 mr-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zm12.73-1.41A8 8 0 1 0 4.34 4.34a8 8 0 0 0 11.32 11.32zM9 11V9h2v6H9v-4zm0-6h2v2H9V5z" />
                </svg>
              </div>
              <div>
                <p className="font-bold">Connection Issue</p>
                <p className="text-sm">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="text-red-500 underline text-sm mt-1"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {!selectedSong ? (
            /* Split View: Hymnal & Local Songs */
            <div className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-hidden">
              {/* Hymnal Section */}
              <div className="bg-white rounded-lg shadow-lg p-6 flex flex-col overflow-hidden">
                <div
                  className="mb-4 pb-4 border-b flex-shrink-0"
                  style={{ borderColor: "#865014" }}
                >
                  <h2 className="text-xl" style={{ color: "#865014" }}>
                    Hymnal Songs
                    <span className="ml-2 text-sm bg-amber-100 text-amber-800 px-2 py-1 rounded">
                      {hymnalSongs.length} songs
                    </span>
                  </h2>
                  <p className="text-sm text-gray-600">ውዳሴ መዝሙሮች</p>
                </div>
                <SongList
                  songs={hymnalSongs}
                  onSelectSong={setSelectedSong}
                  isAdmin={isAdmin}
                  onEditSong={handleEditSong}
                  onDeleteSong={handleDeleteSong}
                />
              </div>

              {/* Local Songs Section */}
              <div className="bg-white rounded-lg shadow-lg p-6 flex flex-col overflow-hidden">
                <div
                  className="mb-4 pb-4 border-b flex-shrink-0"
                  style={{ borderColor: "#E0AE3F" }}
                >
                  <h2 className="text-xl" style={{ color: "#E0AE3F" }}>
                    Local Songs
                    <span className="ml-2 text-sm bg-amber-100 text-amber-800 px-2 py-1 rounded">
                      {localSongs.length} songs
                    </span>
                  </h2>
                  <p className="text-sm text-gray-600">ሀገርኛ መዝሙሮች</p>
                </div>
                <SongList
                  songs={localSongs}
                  onSelectSong={setSelectedSong}
                  isAdmin={isAdmin}
                  onEditSong={handleEditSong}
                  onDeleteSong={handleDeleteSong}
                />
              </div>
            </div>
          ) : (
            /* Song Viewer */
            <SongViewer
              song={selectedSong}
              onClose={() => setSelectedSong(null)}
              background={background}
            />
          )}
        </div>

        {/* Admin Panel */}
        {isAdmin && showAdminPanel && (
          <AdminPanel
            songs={songs}
            onAddSong={handleAddSong}
            onEditSong={handleEditSong}
            onDeleteSong={handleDeleteSong}
            onClose={() => setShowAdminPanel(false)}
            background={background}
            onBackgroundChange={setBackground}
          />
        )}
      </div>
    </>
  );
}
