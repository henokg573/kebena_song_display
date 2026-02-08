import { useEffect, useState } from "react";
import { DisplayScreen } from "./components/DisplayScreen";
import { Loader2 } from "lucide-react";

export default function DisplayPage() {
  const [roomId, setRoomId] = useState<string>("");
  const [background, setBackground] = useState("#000000");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Extract room ID from URL
    const path = window.location.pathname;
    const pathParts = path.split("/");
    const id = pathParts[pathParts.length - 1] || "default";

    setRoomId(id);

    // Load background from localStorage or default
    const savedBg = localStorage.getItem(`display_bg_${id}`) || "#000000";
    setBackground(savedBg);

    // Listen for background updates
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === "SET_BACKGROUND") {
        setBackground(e.data.background);
        localStorage.setItem(`display_bg_${id}`, e.data.background);
      }
    };

    window.addEventListener("message", handleMessage);

    setLoading(false);

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-white mx-auto mb-4" />
          <p className="text-white">Loading display screen...</p>
        </div>
      </div>
    );
  }

  return <DisplayScreen roomId={roomId} initialBackground={background} />;
}
