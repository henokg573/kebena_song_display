import { useState, useEffect } from "react";
import { useWebSocket } from "../hooks/useWebSocket";

interface DisplayScreenProps {
  roomId: string;
  initialBackground?: string;
}

export function DisplayScreen({
  roomId,
  initialBackground = "#000000",
}: DisplayScreenProps) {
  const [currentSong, setCurrentSong] = useState<any>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [background, setBackground] = useState(initialBackground);
  const [isConnected, setIsConnected] = useState(false);

  const { isConnected: wsConnected } = useWebSocket(
    "display",
    roomId,
    (message) => {
      console.log("Display received:", message);

      switch (message.type) {
        case "select_song":
          setCurrentSong(message.data.song);
          setCurrentSlide(0);
          break;

        case "change_slide":
          if (message.data?.slideIndex !== undefined) {
            setCurrentSlide(message.data.slideIndex);
          }
          break;

        case "clear_song":
          setCurrentSong(null);
          setCurrentSlide(0);
          break;

        case "background_changed":
          setBackground(message.data.background || initialBackground);
          break;

        case "welcome":
          setIsConnected(true);
          break;
      }
    },
  );

  // Handle background changes from parent window
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === "SET_BACKGROUND") {
        setBackground(e.data.background);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Notify parent window we're ready
  useEffect(() => {
    window.parent?.postMessage({ type: "DISPLAY_READY" }, "*");
  }, []);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center transition-all duration-500 p-4"
      style={{
        background: background,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Connection Status */}
      <div className="absolute top-4 left-4 flex items-center gap-2">
        <div
          className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
        />
        <span className="text-white/70 text-sm">
          {isConnected ? "Connected" : "Connecting..."}
        </span>
      </div>

      {/* Room ID */}
      <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
        Room: {roomId}
      </div>

      {/* Slide Content */}
      {currentSong ? (
        <div className="w-full max-w-6xl px-4 md:px-8 text-center">
          <div
            className="text-white text-3xl md:text-5xl lg:text-6xl leading-relaxed whitespace-pre-line"
            style={{
              textShadow:
                "2px 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)",
            }}
          >
            {currentSong.lyrics[currentSlide]}
          </div>

          {/* Slide Indicator */}
          <div className="absolute bottom-8 right-8 text-white/70 text-xl">
            {currentSlide + 1} / {currentSong.lyrics.length}
          </div>

          {/* Song Info */}
          <div className="absolute bottom-8 left-8 text-white/50 text-lg hidden md:block">
            {currentSong.titleEnglish}
          </div>
        </div>
      ) : (
        /* Default Display (no song) */
        <div className="text-center">
          <div className="text-white/50 text-2xl md:text-4xl mb-4">
            Kebena Church
          </div>
          <div className="text-white/30 text-lg md:text-2xl">
            Waiting for song selection...
          </div>
          <div className="text-white/20 text-sm md:text-lg mt-4 md:mt-8">
            Room: {roomId}
          </div>
          <div className="text-white/10 text-xs md:text-sm mt-2">
            {isConnected
              ? "Ready to receive songs"
              : "Connecting to control..."}
          </div>
        </div>
      )}
    </div>
  );
}
