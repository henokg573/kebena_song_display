import { useState, useEffect, useCallback } from "react";
import { SongList } from "./components/SongList";
import { SongViewer } from "./components/SongViewer";
import { AdminPanel } from "./components/AdminPanel";
import { LoginScreen } from "./components/LoginScreen";
import { MobileControl } from "./components/MobileControl";
import { EditSongDialog } from "./components/EditSongDialog";
import { Button } from "./components/ui/button";
import {
  Settings,
  LogOut,
  Loader2,
  Smartphone,
  User,
  RefreshCw,
} from "lucide-react";
import { Song, User as UserType } from "./types";
import { toast, Toaster } from "sonner";
import churchLogo from "figma:asset/3887ae57771394e51301a4417cbc2775554606f6.png";
import { authAPI, songAPI } from "./services/api";
import { useWebSocket } from "./hooks/useWebSocket";

export default function App() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showMobileControl, setShowMobileControl] = useState(false);
  const [background, setBackground] = useState<string>("#1a1a2e");
  const [extendedScreenBackground, setExtendedScreenBackground] =
    useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [roomId, setRoomId] = useState<string>("");
  const [presentationWindow, setPresentationWindow] = useState<Window | null>(
    null,
  );
  const [isReconnecting, setIsReconnecting] = useState(false);

  // WebSocket for control device
  const { sendMessage, isConnected, reconnect } = useWebSocket(
    "control",
    roomId || "",
    (message) => {
      console.log("Received WebSocket message:", message);

      switch (message.type) {
        case "select_song":
          if (message.data?.song) {
            // Find the song in our list
            const foundSong = songs.find((s) => s.id === message.data.song.id);
            if (foundSong) {
              setSelectedSong(foundSong);
              toast.info(`Remote: "${foundSong.titleEnglish}" selected`);
            }
          }
          break;

        case "change_slide":
          if (message.data?.slideIndex !== undefined && selectedSong) {
            // This would need to be handled in SongViewer
            // We'll just notify
            console.log("Remote slide change to:", message.data.slideIndex);
          }
          break;

        case "clear_song":
          setSelectedSong(null);
          toast.info("Remote: Song cleared");
          break;

        case "playback_control":
          if (message.data?.action === "play") {
            toast.info("Remote: Autoplay started");
          } else if (message.data?.action === "pause") {
            toast.info("Remote: Autoplay paused");
          }
          break;
      }
    },
  );

  // Load songs from backend on component mount
  const loadSongs = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    loadSongs();
  }, [loadSongs]);

  // Check if user is already logged in
  useEffect(() => {
    if (authAPI.isAuthenticated()) {
      const user = authAPI.getCurrentUser();
      if (user) {
        setCurrentUser(user);
      }
    }
  }, []);

  // Load extended screen background from localStorage
  useEffect(() => {
    const savedBackground = localStorage.getItem("extendedScreenBackground");
    if (savedBackground) {
      setExtendedScreenBackground(savedBackground);
    }
  }, []);

  // Generate room ID on first load
  useEffect(() => {
    if (!roomId) {
      const savedRoomId = localStorage.getItem("mobileRoomId");
      if (savedRoomId) {
        setRoomId(savedRoomId);
      } else {
        const newRoomId = Math.random()
          .toString(36)
          .substring(2, 8)
          .toUpperCase();
        setRoomId(newRoomId);
        localStorage.setItem("mobileRoomId", newRoomId);
      }
    }
  }, [roomId]);

  // Notify display screen when song changes
  useEffect(() => {
    if (selectedSong && roomId && isConnected) {
      // Send song to display via WebSocket
      sendMessage("select_song", {
        song: selectedSong,
        slideIndex: 0,
        timestamp: new Date().toISOString(),
      });

      // Also update presentation window if open
      if (presentationWindow && !presentationWindow.closed) {
        presentationWindow.postMessage(
          {
            type: "UPDATE_SONG",
            song: selectedSong,
            slideIndex: 0,
          },
          "*",
        );
      }
    }
  }, [selectedSong, roomId, isConnected, sendMessage, presentationWindow]);

  // Handle song slide changes
  const handleSlideChange = useCallback(
    (slideIndex: number) => {
      if (selectedSong && roomId && isConnected) {
        sendMessage("change_slide", { slideIndex });

        // Also update presentation window
        if (presentationWindow && !presentationWindow.closed) {
          presentationWindow.postMessage(
            {
              type: "UPDATE_SLIDE",
              slideIndex,
            },
            "*",
          );
        }
      }
    },
    [selectedSong, roomId, isConnected, sendMessage, presentationWindow],
  );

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
        await loadSongs();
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
      await loadSongs();

      // Update selected song if it's the one being edited
      if (selectedSong?.id === id) {
        setSelectedSong({ ...selectedSong, ...updatedSong });
      }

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
      await loadSongs();
      if (selectedSong?.id === id) {
        setSelectedSong(null);
        // Notify display screen
        if (roomId && isConnected) {
          sendMessage("clear_song", {});
        }
      }

      toast.success("Song deleted successfully!");
    } catch (error: any) {
      console.error("❌ Failed to delete song:", error);
      toast.error("Failed to delete song", {
        description: error.message || "Please try again",
      });
    }
  };

  const handleExtendedScreenBackgroundChange = (bg: string) => {
    setExtendedScreenBackground(bg);
    localStorage.setItem("extendedScreenBackground", bg);

    // Notify display screen
    if (roomId && isConnected) {
      sendMessage("background_changed", { background: bg });
    }

    // Update presentation window
    if (presentationWindow && !presentationWindow.closed) {
      presentationWindow.postMessage(
        {
          type: "SET_BACKGROUND",
          background: bg,
        },
        "*",
      );
    }
  };

  const handleSongSelect = (song: Song) => {
    setSelectedSong(song);
  };

  const handleSongClose = () => {
    setSelectedSong(null);
    // Notify display screen
    if (roomId && isConnected) {
      sendMessage("clear_song", {});
    }

    // Clear presentation window
    if (presentationWindow && !presentationWindow.closed) {
      presentationWindow.postMessage({ type: "CLEAR_SONG" }, "*");
    }
  };

  const handleOpenPresentationWindow = () => {
    // Close existing window if open
    if (presentationWindow && !presentationWindow.closed) {
      presentationWindow.close();
    }

    const win = window.open(
      "",
      "ChurchDisplay",
      "width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no",
    );

    if (!win) {
      alert(
        "Please allow popups for this site to open the presentation window.",
      );
      return;
    }

    // Write the display HTML
    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Kebena Church - Song Display</title>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      width: 100vw; height: 100vh; overflow: hidden;
      background: ${extendedScreenBackground || "#000000"};
      transition: background 0.5s ease;
      display: flex; align-items: center; justify-content: center;
    }
    #slide-container {
      width: 90%; max-width: 1600px; min-height: 80%;
      padding: 40px; display: flex; align-items: center; 
      justify-content: center; text-align: center;
    }
    #slide-content {
      color: #ffffff; font-size: 4rem; line-height: 1.5;
      white-space: pre-line; text-shadow: 2px 2px 4px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5);
      font-weight: 500; letter-spacing: 0.5px;
      opacity: 0; animation: fadeIn 0.8s ease forwards;
    }
    #slide-info {
      position: absolute; bottom: 20px; right: 20px;
      color: rgba(255,255,255,0.7); font-size: 1.5rem;
      background: rgba(0,0,0,0.3); padding: 10px 20px; border-radius: 10px;
    }
    #room-info {
      position: absolute; top: 20px; left: 20px;
      color: rgba(255,255,255,0.5); font-size: 1rem;
      background: rgba(0,0,0,0.3); padding: 8px 16px; border-radius: 8px;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
</head>
<body>
  <div id="room-info">Room: ${roomId}</div>
  <div id="slide-container">
    <div id="slide-content"></div>
  </div>
  <div id="slide-info">Ready</div>

  <script>
    // Notify parent we're ready
    window.opener.postMessage({ type: 'PRESENTATION_READY' }, '*');
    
    // Listen for messages from parent
    window.addEventListener('message', e => {
      const slideContent = document.getElementById('slide-content');
      const slideInfo = document.getElementById('slide-info');
      const body = document.body;
      const roomInfo = document.getElementById('room-info');

      if (e.data.type === 'UPDATE_SONG') {
        slideContent.textContent = e.data.song.lyrics[0] || '';
        slideInfo.textContent = \`Slide 1/\${e.data.song.lyrics.length}\`;
        roomInfo.textContent = \`Room: ${roomId}\`;
      }

      if (e.data.type === 'UPDATE_SLIDE') {
        if (e.data.song?.lyrics?.[e.data.slideIndex]) {
          slideContent.textContent = e.data.song.lyrics[e.data.slideIndex];
          slideInfo.textContent = \`Slide \${e.data.slideIndex + 1}/\${e.data.song.lyrics.length}\`;
        }
      }

      if (e.data.type === 'SET_BACKGROUND') {
        body.style.background = e.data.background;
      }

      if (e.data.type === 'CLEAR_SONG') {
        slideContent.textContent = '';
        slideInfo.textContent = 'Ready';
        body.style.background = '${extendedScreenBackground || "#000000"}';
      }

      if (e.data.type === 'SET_ROOM') {
        roomInfo.textContent = \`Room: \${e.data.roomId}\`;
      }
    });

    // Listen for keyboard events (pass to parent)
    window.addEventListener('keydown', e => {
      if ([' ', 'ArrowLeft', 'ArrowRight', 'Escape', 'm', 'd', 'a', 'f', 'r'].includes(e.key)) {
        e.preventDefault();
        window.opener.postMessage({ type: 'KEY_EVENT', key: e.key }, '*');
      }
    });
  </script>
</body>
</html>
    `);

    win.document.close();
    setPresentationWindow(win);

    // Send initial song if one is selected
    if (selectedSong) {
      setTimeout(() => {
        win.postMessage(
          {
            type: "UPDATE_SONG",
            song: selectedSong,
            slideIndex: 0,
          },
          "*",
        );
      }, 500);
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    setCurrentUser(null);
    setSelectedSong(null);
    setShowAdminPanel(false);
    setShowMobileControl(false);

    // Close presentation window
    if (presentationWindow && !presentationWindow.closed) {
      presentationWindow.close();
    }
  };

  const handleReconnectWebSocket = () => {
    setIsReconnecting(true);
    reconnect();
    setTimeout(() => setIsReconnecting(false), 2000);
  };

  return (
    <>
      <Toaster position="top-right" />
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Header */}
        <header
          className="text-white p-3 md:p-4 shadow-lg flex-shrink-0"
          style={{ background: "linear-gradient(to right, #865014, #E0AE3F)" }}
        >
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2 md:gap-4">
              <img
                src={churchLogo}
                alt="Kebena Church Logo"
                className="h-8 w-8 md:h-12 md:w-12 object-contain"
              />
              <div>
                <h1 className="text-lg md:text-2xl font-semibold">
                  Kebena Church Song Display
                </h1>
                <p className="text-xs md:text-sm" style={{ color: "#F6EBD8" }}>
                  የቀበና ቤተክርስትያን የመዝሙር ማሳያ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 md:gap-3">
              <div className="text-right mr-1 md:mr-2 hidden sm:block">
                <div className="flex items-center gap-1">
                  <User className="size-3 md:size-4" />
                  <p className="text-xs md:text-sm">{currentUser?.name}</p>
                </div>
                <p className="text-xs" style={{ color: "#F6EBD8" }}>
                  {isAdmin ? "Administrator" : "User"}
                </p>
              </div>
              {isAdmin && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMobileControl(true)}
                    className="bg-white/10 text-white border-white/50 hover:bg-white/30 hover:border-white text-xs md:text-sm h-8 md:h-10"
                  >
                    <Smartphone className="size-3 md:size-4 mr-1" />
                    <span className="hidden md:inline">Mobile</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAdminPanel(!showAdminPanel)}
                    className="bg-white/10 text-white border-white/50 hover:bg-white/30 hover:border-white text-xs md:text-sm h-8 md:h-10"
                  >
                    <Settings className="size-3 md:size-4 mr-1" />
                    <span className="hidden md:inline">Admin</span>
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="bg-white/10 text-white border-white/50 hover:bg-white/30 hover:border-white text-xs md:text-sm h-8 md:h-10"
              >
                <LogOut className="size-3 md:size-4 mr-1" />
                <span className="hidden md:inline">Logout</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div
            className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3 md:p-4"
            role="alert"
          >
            <div className="flex items-center">
              <div className="py-1">
                <svg
                  className="fill-current h-5 w-5 md:h-6 md:w-6 text-red-500 mr-2 md:mr-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zm12.73-1.41A8 8 0 1 0 4.34 4.34a8 8 0 0 0 11.32 11.32zM9 11V9h2v6H9v-4zm0-6h2v2H9V5z" />
                </svg>
              </div>
              <div>
                <p className="font-bold text-sm md:text-base">
                  Connection Issue
                </p>
                <p className="text-xs md:text-sm">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="text-red-500 underline text-xs md:text-sm mt-1"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WebSocket Status Bar */}
        <div className="bg-blue-50 border-b border-blue-200 px-3 md:px-4 py-1 md:py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
            />
            <span className="text-xs md:text-sm">
              Room:{" "}
              <code className="bg-white px-2 py-1 rounded font-mono">
                {roomId}
              </code>
              <span className="mx-2">•</span>
              {isConnected ? "Connected to display" : "Connecting..."}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(roomId);
                toast.success("Room ID copied to clipboard!");
              }}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Copy ID
            </button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReconnectWebSocket}
              disabled={isReconnecting}
              className="h-6 text-xs"
            >
              <RefreshCw
                className={`size-3 ${isReconnecting ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {!selectedSong ? (
            /* Split View: Hymnal & Local Songs - Side by Side Layout */
            <div className="flex-1 flex flex-col lg:flex-row gap-3 md:gap-4 p-3 md:p-4 overflow-hidden">
              {/* Hymnal Section */}
              <div className="flex-1 bg-white rounded-lg shadow-lg p-3 md:p-4 flex flex-col overflow-hidden min-h-0">
                <div
                  className="mb-3 md:mb-4 pb-3 md:pb-4 border-b flex-shrink-0"
                  style={{ borderColor: "#865014" }}
                >
                  <h2
                    className="text-lg md:text-xl font-semibold"
                    style={{ color: "#865014" }}
                  >
                    Hymnal Songs
                    <span className="ml-2 text-xs md:text-sm bg-amber-100 text-amber-800 px-2 py-1 rounded">
                      {hymnalSongs.length}
                    </span>
                  </h2>
                  <p className="text-xs md:text-sm text-gray-600">ውዳሴ መዝሙሮች</p>
                </div>
                <SongList
                  songs={hymnalSongs}
                  onSelectSong={handleSongSelect}
                  isAdmin={isAdmin}
                  onEditSong={(song) => setEditingSong(song)}
                  onDeleteSong={handleDeleteSong}
                />
              </div>

              {/* Divider for mobile, invisible on desktop */}
              <div className="h-px bg-gray-200 lg:hidden"></div>

              {/* Local Songs Section */}
              <div className="flex-1 bg-white rounded-lg shadow-lg p-3 md:p-4 flex flex-col overflow-hidden min-h-0">
                <div
                  className="mb-3 md:mb-4 pb-3 md:pb-4 border-b flex-shrink-0"
                  style={{ borderColor: "#E0AE3F" }}
                >
                  <h2
                    className="text-lg md:text-xl font-semibold"
                    style={{ color: "#E0AE3F" }}
                  >
                    Local Songs
                    <span className="ml-2 text-xs md:text-sm bg-amber-100 text-amber-800 px-2 py-1 rounded">
                      {localSongs.length}
                    </span>
                  </h2>
                  <p className="text-xs md:text-sm text-gray-600">ሀገርኛ መዝሙሮች</p>
                </div>
                <SongList
                  songs={localSongs}
                  onSelectSong={handleSongSelect}
                  isAdmin={isAdmin}
                  onEditSong={(song) => setEditingSong(song)}
                  onDeleteSong={handleDeleteSong}
                />
              </div>
            </div>
          ) : (
            /* Song Viewer */
            <SongViewer
              song={selectedSong}
              onClose={handleSongClose}
              background={background}
              extendedBackground={extendedScreenBackground}
              roomId={roomId}
              onSlideChange={handleSlideChange}
              onOpenPresentationWindow={handleOpenPresentationWindow}
              presentationWindow={presentationWindow}
            />
          )}
        </div>

        {/* Admin Panel - Updated to show songs side by side */}
        {isAdmin && showAdminPanel && (
          <AdminPanel
            songs={songs}
            onAddSong={handleAddSong}
            onEditSong={handleEditSong}
            onDeleteSong={handleDeleteSong}
            onClose={() => setShowAdminPanel(false)}
            background={background}
            onBackgroundChange={setBackground}
            extendedScreenBackground={extendedScreenBackground}
            onExtendedScreenBackgroundChange={
              handleExtendedScreenBackgroundChange
            }
          />
        )}

        {/* Mobile Control Panel */}
        {isAdmin && showMobileControl && (
          <MobileControl
            isOpen={showMobileControl}
            onClose={() => setShowMobileControl(false)}
            currentSong={selectedSong}
            roomId={roomId}
            extendedBackground={extendedScreenBackground}
            onOpenDisplay={handleOpenPresentationWindow}
          />
        )}

        {/* Edit Song Dialog */}
        {editingSong && (
          <EditSongDialog
            song={editingSong}
            onClose={() => setEditingSong(null)}
            onSave={(updatedSong) => {
              handleEditSong(editingSong.id, updatedSong);
              setEditingSong(null);
            }}
          />
        )}
      </div>
    </>
  );
}
