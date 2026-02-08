import { useState, useEffect, useRef } from "react";
import { Song } from "../types";
import { Button } from "./ui/button";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Moon,
  Sun,
  Monitor,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useWebSocket } from "../hooks/useWebSocket";

interface SongViewerProps {
  song: Song;
  onClose: () => void;
  background: string;
  extendedBackground?: string;
  roomId: string | null;
  onSlideChange?: (slideIndex: number) => void;
}

export function SongViewer({
  song,
  onClose,
  background,
  extendedBackground = "",
  roomId,
  onSlideChange,
}: SongViewerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [presentationReady, setPresentationReady] = useState(false);
  const [remoteControlEnabled, setRemoteControlEnabled] = useState(true);

  const presentationWindow = useRef<Window | null>(null);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // WebSocket for receiving remote control commands
  const { sendMessage } = useWebSocket("control", roomId || "", (message) => {
    if (!remoteControlEnabled) return;

    switch (message.type) {
      case "change_slide":
        if (message.data?.slideIndex !== undefined) {
          setCurrentSlide(message.data.slideIndex);
        }
        break;
      case "playback_control":
        if (message.data?.action === "play") {
          setIsAutoPlay(true);
        } else if (message.data?.action === "pause") {
          setIsAutoPlay(false);
        }
        break;
      case "clear_song":
        onClose();
        break;
    }
  });

  /* ----------------------------------
     Slide Navigation
  -----------------------------------*/
  const nextSlide = () => {
    if (currentSlide < song.lyrics.length - 1) {
      const newSlide = currentSlide + 1;
      setCurrentSlide(newSlide);
      onSlideChange?.(newSlide);

      // Notify other devices
      if (roomId) {
        sendMessage("change_slide", { slideIndex: newSlide });
      }
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      const newSlide = currentSlide - 1;
      setCurrentSlide(newSlide);
      onSlideChange?.(newSlide);

      // Notify other devices
      if (roomId) {
        sendMessage("change_slide", { slideIndex: newSlide });
      }
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    onSlideChange?.(index);

    // Notify other devices
    if (roomId) {
      sendMessage("change_slide", { slideIndex: index });
    }
  };

  const handleKey = (key: string) => {
    switch (key) {
      case "ArrowRight":
      case " ":
        nextSlide();
        break;
      case "ArrowLeft":
        prevSlide();
        break;
      case "m":
      case "M":
        setIsMuted(!isMuted);
        break;
      case "d":
      case "D":
        setIsDarkMode(!isDarkMode);
        break;
      case "Escape":
        if (isFullscreen) {
          exitFullscreen();
        } else {
          onClose();
        }
        break;
      case "a":
      case "A":
        setIsAutoPlay(!isAutoPlay);
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "r":
      case "R":
        setRemoteControlEnabled(!remoteControlEnabled);
        break;
    }
  };

  /* ----------------------------------
     Autoplay
  -----------------------------------*/
  useEffect(() => {
    if (!isAutoPlay) {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
      return;
    }

    autoPlayRef.current = setInterval(() => {
      if (currentSlide < song.lyrics.length - 1) {
        nextSlide();
      } else {
        setIsAutoPlay(false);
      }
    }, 5000);

    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
      }
    };
  }, [isAutoPlay, currentSlide, song.lyrics.length]);

  /* ----------------------------------
     Keyboard + Message Listeners
  -----------------------------------*/
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        [
          " ",
          "ArrowLeft",
          "ArrowRight",
          "Escape",
          "m",
          "d",
          "a",
          "f",
          "r",
        ].includes(e.key)
      ) {
        e.preventDefault();
      }
      handleKey(e.key);
    };

    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "KEY_EVENT") {
        handleKey(e.data.key);
      } else if (e.data?.type === "PRESENTATION_READY") {
        setPresentationReady(true);
        updatePresentationWindow();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("message", onMessage);
    };
  }, [currentSlide, isDarkMode, isMuted, isAutoPlay, isFullscreen]);

  /* ----------------------------------
     Fullscreen Handling
  -----------------------------------*/
  const toggleFullscreen = () => {
    if (!isFullscreen) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      exitFullscreen();
    }
  };

  const exitFullscreen = () => {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
    setIsFullscreen(false);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  /* ----------------------------------
     Presentation Window
  -----------------------------------*/
  const openPresentationWindow = () => {
    if (presentationWindow.current && !presentationWindow.current.closed) {
      presentationWindow.current.focus();
      return;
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

    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Kebena Church - Song Display</title>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: ${extendedBackground || "#000000"};
      transition: background 0.5s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    #slide-container {
      width: 90%;
      max-width: 1600px;
      min-height: 80%;
      padding: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    #slide-content {
      color: #ffffff;
      font-size: 4rem;
      line-height: 1.5;
      white-space: pre-line;
      text-shadow: 
        2px 2px 4px rgba(0,0,0,0.8),
        0 0 20px rgba(0,0,0,0.5);
      font-weight: 500;
      letter-spacing: 0.5px;
      opacity: 0;
      animation: fadeIn 0.8s ease forwards;
    }

    #slide-info {
      position: absolute;
      bottom: 20px;
      right: 20px;
      color: rgba(255,255,255,0.7);
      font-size: 1.5rem;
      background: rgba(0,0,0,0.3);
      padding: 10px 20px;
      border-radius: 10px;
    }

    #room-info {
      position: absolute;
      top: 20px;
      left: 20px;
      color: rgba(255,255,255,0.5);
      font-size: 1rem;
      background: rgba(0,0,0,0.3);
      padding: 8px 16px;
      border-radius: 8px;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @media (max-width: 1200px) {
      #slide-content { font-size: 3.5rem; }
    }
    
    @media (max-width: 768px) {
      #slide-content { font-size: 2.8rem; }
      #slide-info { font-size: 1.2rem; }
      #room-info { font-size: 0.9rem; }
    }

    @media (max-width: 480px) {
      #slide-content { font-size: 2.2rem; }
      #slide-container { padding: 20px; }
    }
  </style>
</head>
<body>
  <div id="room-info">Room: ${roomId || "Not connected"}</div>
  <div id="slide-container">
    <div id="slide-content"></div>
  </div>
  <div id="slide-info">Slide 1/${song?.lyrics?.length || 1}</div>

  <script>
    // Notify parent that presentation is ready
    window.opener.postMessage({ type: 'PRESENTATION_READY' }, '*');
    window.focus();

    // Listen for keyboard events
    window.addEventListener('keydown', e => {
      if ([' ', 'ArrowLeft', 'ArrowRight', 'Escape', 'm', 'd', 'a', 'f', 'r'].includes(e.key)) {
        e.preventDefault();
        window.opener.postMessage(
          { type: 'KEY_EVENT', key: e.key },
          '*'
        );
      }
    });

    // Listen for messages from parent
    window.addEventListener('message', e => {
      const slideContent = document.getElementById('slide-content');
      const slideInfo = document.getElementById('slide-info');
      const body = document.body;
      const roomInfo = document.getElementById('room-info');

      if (e.data.type === 'SHOW_SONG') {
        slideContent.textContent = e.data.content;
        slideInfo.textContent = \`Slide \${e.data.slideNumber + 1}/\${e.data.totalSlides}\`;
        roomInfo.textContent = \`Room: \${e.data.roomId || 'Not connected'}\`;
      }

      if (e.data.type === 'UPDATE_SLIDE') {
        slideContent.textContent = e.data.content;
        slideInfo.textContent = \`Slide \${e.data.slideNumber + 1}/\${e.data.totalSlides}\`;
      }

      if (e.data.type === 'SET_BACKGROUND') {
        body.style.background = e.data.background;
      }

      if (e.data.type === 'CLEAR_SONG') {
        slideContent.textContent = '';
        slideInfo.textContent = 'Ready';
        body.style.background = '${extendedBackground || "#000000"}';
      }

      if (e.data.type === 'SET_ROOM') {
        roomInfo.textContent = \`Room: \${e.data.roomId}\`;
      }
    });

    // Auto-reconnect if parent closes
    setInterval(() => {
      if (window.opener.closed) {
        document.body.innerHTML = '<div style="color: white; text-align: center; padding: 40px;">Presentation ended. Close this window.</div>';
      }
    }, 1000);
  </script>
</body>
</html>
    `);

    win.document.close();
    presentationWindow.current = win;
  };

  /* ----------------------------------
     Sync slide to presentation window
  -----------------------------------*/
  const updatePresentationWindow = () => {
    if (!presentationWindow.current || presentationWindow.current.closed) {
      setPresentationReady(false);
      return;
    }

    presentationWindow.current.postMessage(
      {
        type: "UPDATE_SLIDE",
        content: song.lyrics[currentSlide],
        slideNumber: currentSlide,
        totalSlides: song.lyrics.length,
        roomId: roomId,
      },
      "*",
    );
  };

  useEffect(() => {
    if (presentationReady) {
      updatePresentationWindow();
    }
  }, [currentSlide, presentationReady, song.lyrics, roomId]);

  /* ----------------------------------
     Initialize presentation with song
  -----------------------------------*/
  useEffect(() => {
    if (!presentationWindow.current || presentationWindow.current.closed) {
      openPresentationWindow();
    } else {
      presentationWindow.current.postMessage(
        {
          type: "SHOW_SONG",
          content: song.lyrics[currentSlide],
          slideNumber: currentSlide,
          totalSlides: song.lyrics.length,
          roomId: roomId,
        },
        "*",
      );
    }
  }, [song.id, roomId]);

  /* ----------------------------------
     Update background when it changes
  -----------------------------------*/
  useEffect(() => {
    if (presentationWindow.current && !presentationWindow.current.closed) {
      presentationWindow.current.postMessage(
        {
          type: "SET_BACKGROUND",
          background: extendedBackground,
        },
        "*",
      );
    }
  }, [extendedBackground]);

  /* ----------------------------------
     Clear song (return to background)
  -----------------------------------*/
  const clearSong = () => {
    if (presentationWindow.current && !presentationWindow.current.closed) {
      presentationWindow.current.postMessage({ type: "CLEAR_SONG" }, "*");
    }
    onClose();
  };

  /* ----------------------------------
     Responsive Design
  -----------------------------------*/
  const bgColor = isDarkMode ? "#000000" : "#f8f9fa";
  const textColor = isDarkMode ? "#ffffff" : "#1a1a2e";
  const controlBg = isDarkMode ? "rgba(0,0,0,0.9)" : "rgba(255,255,255,0.9)";

  // Responsive font size based on screen width
  const getFontSize = () => {
    if (typeof window === "undefined") return "3.5rem";
    const width = window.innerWidth;
    if (width < 640) return "2rem";
    if (width < 768) return "2.5rem";
    if (width < 1024) return "3rem";
    return "3.5rem";
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: bgColor }}
    >
      {/* Top Control Bar - Responsive */}
      <div
        className="p-2 md:p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 md:gap-0 border-b"
        style={{
          backgroundColor: controlBg,
          borderColor: isDarkMode ? "#333" : "#e5e7eb",
        }}
      >
        <div className="flex flex-wrap items-center gap-2 md:gap-4 w-full md:w-auto">
          <div className="flex items-center gap-1 md:gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={openPresentationWindow}
              className="hover:bg-gray-200 dark:hover:bg-gray-800 h-8 md:h-10"
              title="Open/Refresh presentation window"
            >
              <Monitor className="size-3 md:size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className={`hover:bg-gray-200 dark:hover:bg-gray-800 h-8 md:h-10 ${
                isAutoPlay ? "text-green-600" : ""
              }`}
              title="Toggle autoplay (5s per slide)"
            >
              {isAutoPlay ? (
                <Pause className="size-3 md:size-4" />
              ) : (
                <Play className="size-3 md:size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="hover:bg-gray-200 dark:hover:bg-gray-800 h-8 md:h-10"
              title="Toggle dark/light mode"
            >
              {isDarkMode ? (
                <Sun className="size-3 md:size-4" />
              ) : (
                <Moon className="size-3 md:size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMuted(!isMuted)}
              className="hover:bg-gray-200 dark:hover:bg-gray-800 h-8 md:h-10"
              title="Toggle sound"
            >
              {isMuted ? (
                <VolumeX className="size-3 md:size-4" />
              ) : (
                <Volume2 className="size-3 md:size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleFullscreen}
              className="hover:bg-gray-200 dark:hover:bg-gray-800 h-8 md:h-10"
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="size-3 md:size-4" />
              ) : (
                <Maximize2 className="size-3 md:size-4" />
              )}
            </Button>
          </div>

          <div className="px-2 md:px-4 py-1 md:py-2 rounded-lg bg-gray-100 dark:bg-gray-800">
            <span className="font-medium text-xs md:text-sm text-gray-700 dark:text-gray-300">
              {currentSlide + 1} / {song.lyrics.length}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <div
              className={`w-2 h-2 rounded-full ${remoteControlEnabled ? "bg-green-500" : "bg-red-500"}`}
            />
            <span className="text-xs text-gray-500">
              {remoteControlEnabled ? "Remote ON" : "Remote OFF"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="text-right">
            <p
              className="text-xs md:text-sm font-medium truncate max-w-[150px] md:max-w-none"
              style={{ color: textColor }}
            >
              {song.titleEnglish}
            </p>
            <p
              className="text-xs opacity-70 truncate max-w-[150px] md:max-w-none"
              style={{ color: textColor }}
            >
              {song.titleAmharic}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSong}
            className="hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900 h-8 md:h-10"
            title="Close song (Esc)"
          >
            <X className="size-3 md:size-4" />
          </Button>
        </div>
      </div>

      {/* Main Content - Responsive */}
      <div
        className="flex-1 flex items-center justify-center relative overflow-hidden p-4 md:p-8"
        style={{
          backgroundColor: bgColor,
          transition: "background-color 0.3s ease",
        }}
      >
        {/* Slide Content */}
        <div
          className="w-full max-w-6xl px-4 md:px-8 text-center whitespace-pre-line break-words"
          style={{
            color: textColor,
            fontSize: getFontSize(),
            lineHeight: 1.6,
            fontWeight: 500,
            textShadow: isDarkMode
              ? "2px 2px 8px rgba(0,0,0,0.7)"
              : "2px 2px 4px rgba(0,0,0,0.1)",
            transition: "color 0.3s ease",
          }}
        >
          {song.lyrics[currentSlide]}
        </div>

        {/* Navigation Hints - Mobile only */}
        <div className="absolute bottom-4 md:bottom-8 left-0 right-0 flex justify-center">
          <div
            className="text-xs opacity-60 md:hidden"
            style={{ color: textColor }}
          >
            ← • → • ESC
          </div>
        </div>
      </div>

      {/* Bottom Navigation Bar - Responsive */}
      <div
        className="p-3 md:p-6 flex flex-col md:flex-row justify-center items-center gap-3 md:gap-6 border-t"
        style={{
          backgroundColor: controlBg,
          borderColor: isDarkMode ? "#333" : "#e5e7eb",
        }}
      >
        <div className="flex gap-3 md:gap-6 w-full md:w-auto justify-center">
          <Button
            onClick={prevSlide}
            disabled={currentSlide === 0}
            className="px-4 md:px-8 py-2 md:py-3 text-sm md:text-lg flex-1 md:flex-none min-w-[100px]"
            variant="outline"
            size="sm"
          >
            <ChevronLeft className="mr-1 md:mr-2 size-3 md:size-4" />
            <span className="hidden md:inline">Previous</span>
            <span className="md:hidden">Prev</span>
          </Button>

          <div className="flex items-center gap-1 md:gap-2">
            {song.lyrics
              .slice(0, Math.min(6, song.lyrics.length))
              .map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 md:w-3 md:h-3 rounded-full transition-all ${
                    currentSlide === index
                      ? "bg-[#865014] scale-125"
                      : "bg-gray-400 hover:bg-gray-500"
                  }`}
                  title={`Go to slide ${index + 1}`}
                />
              ))}
            {song.lyrics.length > 6 && (
              <span className="text-xs md:text-sm text-gray-500 ml-1 md:ml-2">
                +{song.lyrics.length - 6}
              </span>
            )}
          </div>

          <Button
            onClick={nextSlide}
            disabled={currentSlide === song.lyrics.length - 1}
            className="px-4 md:px-8 py-2 md:py-3 text-sm md:text-lg flex-1 md:flex-none min-w-[100px]"
            style={{ backgroundColor: "#865014", color: "white" }}
            size="sm"
          >
            <span className="hidden md:inline">Next</span>
            <span className="md:hidden">Next</span>
            <ChevronRight className="ml-1 md:ml-2 size-3 md:size-4" />
          </Button>
        </div>

        {/* Keyboard Shortcuts - Desktop only */}
        <div className="hidden md:block text-xs text-gray-500">
          Space/→ Next • ← Previous • ESC Close • F Fullscreen
        </div>
      </div>
    </div>
  );
}
