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
} from "lucide-react";

interface SongViewerProps {
  song: Song;
  onClose: () => void;
  background: string; // background image URL
}

export function SongViewer({ song, onClose, background }: SongViewerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const presentationWindow = useRef<Window | null>(null);

  /* ----------------------------------
     Slide helpers
  -----------------------------------*/
  const nextSlide = () => {
    setCurrentSlide((p) => (p < song.lyrics.length - 1 ? p + 1 : p));
  };

  const prevSlide = () => {
    setCurrentSlide((p) => (p > 0 ? p - 1 : p));
  };

  const handleKey = (key: string) => {
    if (key === "ArrowRight") nextSlide();
    else if (key === "ArrowLeft") prevSlide();
    else if (key === " ") setIsAutoPlay((p) => !p);
    else if (key === "Escape") clearSong();
  };

  /* ----------------------------------
     Autoplay
  -----------------------------------*/
  useEffect(() => {
    if (!isAutoPlay) return;

    const t = setInterval(() => {
      setCurrentSlide((p) => (p < song.lyrics.length - 1 ? p + 1 : 0));
    }, 5000);

    return () => clearInterval(t);
  }, [isAutoPlay, song.lyrics.length]);

  /* ----------------------------------
     Keyboard + child window messages
  -----------------------------------*/
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ([" ", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
      handleKey(e.key);
    };

    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "KEY_EVENT") {
        handleKey(e.data.key);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  /* ----------------------------------
     Always-open presentation window
  -----------------------------------*/
  useEffect(() => {
    openPresentationWindow();
    // open only once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPresentationWindow = () => {
    if (presentationWindow.current && !presentationWindow.current.closed) {
      return;
    }

    const win = window.open(
      "",
      "ChurchDisplay",
      "width=1920,height=1080,menubar=no,toolbar=no",
    );

    if (!win) return;

    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Church Display</title>
  <style>
    body {
      margin: 0;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      font-family: system-ui, sans-serif;
      background: black;
    }

    #background {
      position: absolute;
      inset: 0;
      background-image: url('${background}');
      background-size: cover;
      background-position: center;
      z-index: 1;
    }

    #slide {
      position: relative;
      z-index: 2;
      max-width: 90%;
      margin: auto;
      height: 100%;
      display: none;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 3rem;
      line-height: 1.6;
      color: white;
      white-space: pre-line;
      text-shadow: 2px 2px 6px rgba(0,0,0,.6);
    }
  </style>
</head>
<body>
  <div id="background"></div>
  <div id="slide"></div>

  <script>
    window.focus();

    window.addEventListener('keydown', e => {
      window.opener.postMessage(
        { type: 'KEY_EVENT', key: e.key },
        '*'
      );
      if ([' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
    });

    window.addEventListener('message', e => {
      const slide = document.getElementById('slide');
      const bg = document.getElementById('background');

      if (e.data.type === 'SHOW_SONG') {
        slide.style.display = 'flex';
        slide.textContent = e.data.content;
      }

      if (e.data.type === 'UPDATE_SLIDE') {
        slide.textContent = e.data.content;
      }

      if (e.data.type === 'CLEAR_SONG') {
        slide.style.display = 'none';
        slide.textContent = '';
      }

      if (e.data.type === 'SET_BACKGROUND') {
        bg.style.backgroundImage = 'url(' + e.data.background + ')';
      }
    });
  </script>
</body>
</html>
    `);

    win.document.close();
    win.focus();
    presentationWindow.current = win;
  };

  /* ----------------------------------
     Sync slide to church screen
  -----------------------------------*/
  useEffect(() => {
    if (!presentationWindow.current || presentationWindow.current.closed)
      return;

    presentationWindow.current.postMessage(
      {
        type: "SHOW_SONG",
        content: song.lyrics[currentSlide],
      },
      "*",
    );
  }, [currentSlide, song]);

  /* ----------------------------------
     Clear song (return to background)
  -----------------------------------*/
  const clearSong = () => {
    if (!presentationWindow.current || presentationWindow.current.closed)
      return;

    presentationWindow.current.postMessage({ type: "CLEAR_SONG" }, "*");

    onClose();
  };

  /* ----------------------------------
     Studio UI
  -----------------------------------*/
  const bgColor = isDarkMode ? "#000" : "#fff";
  const textColor = isDarkMode ? "#fff" : "#1a1a2e";

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      <div className="bg-black/90 text-white p-4 flex justify-between">
        <div className="flex gap-2 items-center">
          <span className="px-3 py-1 bg-white/10 rounded text-sm">
            {currentSlide + 1} / {song.lyrics.length}
          </span>

          <Button variant="ghost" onClick={openPresentationWindow}>
            <Monitor />
          </Button>

          <Button variant="ghost" onClick={() => setIsAutoPlay((p) => !p)}>
            {isAutoPlay ? <Pause /> : <Play />}
          </Button>

          <Button variant="ghost" onClick={() => setIsDarkMode((p) => !p)}>
            {isDarkMode ? <Sun /> : <Moon />}
          </Button>

          <Button variant="ghost" onClick={clearSong}>
            <X />
          </Button>
        </div>
      </div>

      <div
        className="flex-1 flex items-center justify-center"
        style={{ backgroundColor: bgColor }}
      >
        <div
          className="max-w-5xl text-center whitespace-pre-line"
          style={{
            color: textColor,
            fontSize: "2.5rem",
            lineHeight: 1.6,
          }}
        >
          {song.lyrics[currentSlide]}
        </div>
      </div>

      <div className="bg-black/90 p-6 flex justify-center gap-4">
        <Button onClick={prevSlide} disabled={currentSlide === 0}>
          <ChevronLeft /> Previous
        </Button>

        <Button
          onClick={nextSlide}
          disabled={currentSlide === song.lyrics.length - 1}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
