import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  QrCode,
  Smartphone,
  Monitor,
  Copy,
  Check,
  Users,
  Wifi,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

interface MobileControlProps {
  isOpen: boolean;
  onClose: () => void;
  currentSong?: any;
  roomId: string | null;
  extendedBackground?: string;
}

export function MobileControl({
  isOpen,
  onClose,
  currentSong,
  roomId,
  extendedBackground = "",
}: MobileControlProps) {
  const [connectedDevices, setConnectedDevices] = useState({
    control: 0,
    display: 0,
  });
  const [copied, setCopied] = useState(false);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [showDisplayPreview, setShowDisplayPreview] = useState(false);

  const baseUrl = window.location.origin;
  const controlUrl = `${baseUrl}/control/${roomId}`;
  const displayUrl = `${baseUrl}/display/${roomId}`;

  // Simulate device connections
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setConnectedDevices((prev) => ({
        control: Math.max(
          1,
          prev.control +
            (Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0),
        ),
        display: Math.max(0, prev.display + (Math.random() > 0.8 ? 1 : 0)),
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setCopiedType(type);
      toast.success(`${type} URL copied to clipboard!`);
      setTimeout(() => {
        setCopied(false);
        setCopiedType(null);
      }, 2000);
    });
  };

  const openInNewTab = (url: string, type: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
    toast.success(`Opening ${type} in new tab`);
  };

  const openDisplayScreen = () => {
    const win = window.open(
      displayUrl,
      "ChurchDisplay",
      "width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no",
    );

    if (win) {
      // Inject initial background
      setTimeout(() => {
        win.postMessage(
          {
            type: "SET_BACKGROUND",
            background: extendedBackground || "#000000",
          },
          "*",
        );
      }, 1000);

      toast.success("Display screen opened in new window");
    } else {
      toast.error("Please allow popups to open display screen");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="size-5" />
            Mobile & Multi-Device Control
          </DialogTitle>
          <DialogDescription>
            Use different devices to control songs and display
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-gradient-to-r from-[#865014] to-[#E0AE3F] text-white p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wifi className="size-5" />
                <div>
                  <p className="font-medium">Room: {roomId}</p>
                  <p className="text-sm opacity-90">
                    {connectedDevices.control} control •{" "}
                    {connectedDevices.display} display
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Users className="size-5" />
                <span className="text-xl font-bold">
                  {connectedDevices.control + connectedDevices.display}
                </span>
              </div>
            </div>
          </div>

          {/* Control Device URL */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Smartphone className="size-5 text-[#865014]" />
              <Label className="font-medium">
                Control URL (for your phone)
              </Label>
            </div>
            <div className="flex gap-2">
              <Input value={controlUrl} readOnly className="flex-1 text-sm" />
              <div className="flex gap-1">
                <Button
                  onClick={() => copyToClipboard(controlUrl, "Control")}
                  size="sm"
                  variant="outline"
                  className="h-10"
                >
                  {copied && copiedType === "Control" ? (
                    <Check className="size-4 text-green-600" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
                <Button
                  onClick={() => openInNewTab(controlUrl, "Control Panel")}
                  size="sm"
                  style={{ backgroundColor: "#865014", color: "white" }}
                  className="h-10"
                >
                  Open
                </Button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Open this on your phone to control songs remotely
            </p>
          </div>

          {/* Display Device URL */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Monitor className="size-5 text-[#865014]" />
              <Label className="font-medium">
                Display URL (for church screen)
              </Label>
            </div>
            <div className="flex gap-2">
              <Input value={displayUrl} readOnly className="flex-1 text-sm" />
              <div className="flex gap-1">
                <Button
                  onClick={() => copyToClipboard(displayUrl, "Display")}
                  size="sm"
                  variant="outline"
                  className="h-10"
                >
                  {copied && copiedType === "Display" ? (
                    <Check className="size-4 text-green-600" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
                <Button
                  onClick={openDisplayScreen}
                  size="sm"
                  style={{ backgroundColor: "#865014", color: "white" }}
                  className="h-10"
                >
                  Open Display
                </Button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Open this on the church display computer/projector
            </p>
          </div>

          {/* QR Code for Easy Access */}
          <div className="border-2 border-dashed border-[#E0AE3F] rounded-lg p-4 text-center bg-[#F6EBD8]/30">
            <div className="inline-block p-2 bg-white rounded-lg mb-3">
              <QrCode className="size-32 text-[#865014]" />
            </div>
            <p className="text-sm font-medium text-[#865014]">
              Scan with Phone Camera
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Point your phone camera at this QR code to open control panel
            </p>
          </div>

          {/* Display Preview Toggle */}
          <div className="flex items-center justify-between">
            <Button
              onClick={() => setShowDisplayPreview(!showDisplayPreview)}
              variant="outline"
              size="sm"
              className="w-full"
            >
              {showDisplayPreview ? (
                <>
                  <EyeOff className="size-4 mr-2" />
                  Hide Display Preview
                </>
              ) : (
                <>
                  <Eye className="size-4 mr-2" />
                  Show Display Preview
                </>
              )}
            </Button>
          </div>

          {/* Display Preview */}
          {showDisplayPreview && (
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-gray-800 p-2 text-center">
                <span className="text-white text-sm">
                  Display Screen Preview
                </span>
              </div>
              <div
                className="h-48 relative"
                style={{
                  background: extendedBackground || "#000000",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {currentSong ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <div className="text-white text-center p-4">
                      <p className="text-lg font-bold">Now Playing</p>
                      <p className="text-sm">{currentSong.titleEnglish}</p>
                      <p className="text-xs opacity-75">
                        Slide 1 of {currentSong.lyrics.length}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-white/70 text-center">
                      <Monitor className="size-12 mx-auto mb-2" />
                      <p>Display Screen</p>
                      <p className="text-sm">Waiting for song...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Current Status */}
          {currentSong && (
            <div className="bg-[#F6EBD8] p-4 rounded-lg border border-[#E0AE3F]">
              <p className="text-sm font-medium text-[#865014] mb-2">
                🎵 Currently Playing
              </p>
              <div className="space-y-1">
                <p className="font-medium">{currentSong.titleEnglish}</p>
                <p className="text-sm text-gray-700">
                  {currentSong.titleAmharic}
                </p>
                <p className="text-xs text-gray-500">
                  Slide {1} of {currentSong.lyrics.length}
                </p>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-1">
              How to Use:
            </p>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>1. Open Display URL on church screen</li>
              <li>2. Open Control URL on your phone</li>
              <li>3. Select songs from phone</li>
              <li>4. Songs appear instantly on display</li>
              <li>5. Control slides from phone or keyboard</li>
            </ul>
          </div>

          <div className="flex flex-col md:flex-row justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={onClose}
              className="w-full md:w-auto"
            >
              Close
            </Button>
            <Button
              onClick={() => {
                openInNewTab(controlUrl, "Control Panel");
                onClose();
              }}
              style={{ backgroundColor: "#865014", color: "white" }}
              className="w-full md:w-auto hover:opacity-90"
            >
              <Smartphone className="size-4 mr-2" />
              Open Control Panel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
