import { useEffect, useRef, useState, useCallback } from "react";

interface WebSocketMessage {
  type: string;
  data: any;
  sender?: string;
  timestamp?: string;
}

export function useWebSocket(
  deviceType: "control" | "display",
  roomId: string,
  onMessage?: (message: WebSocketMessage) => void,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const connect = useCallback(() => {
    if (!roomId || !deviceType) return;

    try {
      const ws = new WebSocket(`ws://localhost:8080/${deviceType}/${roomId}`);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log(
          `✅ WebSocket connected as ${deviceType} to room: ${roomId}`,
        );
        setIsConnected(true);
        setConnectionError(null);
        setReconnectAttempts(0);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (onMessage) {
            onMessage(message);
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      ws.onclose = (event) => {
        console.log(`📴 WebSocket disconnected: ${event.code} ${event.reason}`);
        setIsConnected(false);

        // Auto-reconnect after 3 seconds
        if (reconnectAttempts < 5) {
          setTimeout(() => {
            console.log(
              `🔄 Attempting to reconnect (${reconnectAttempts + 1}/5)...`,
            );
            setReconnectAttempts((prev) => prev + 1);
            connect();
          }, 3000);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        setConnectionError("Connection error");
      };
    } catch (error) {
      console.error("Failed to create WebSocket:", error);
      setConnectionError("Failed to connect");
    }
  }, [roomId, deviceType, onMessage, reconnectAttempts]);

  useEffect(() => {
    connect();

    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close(1000, "Component unmounted");
      }
    };
  }, [connect]);

  const sendMessage = useCallback((type: string, data: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }));
      return true;
    } else {
      console.warn("WebSocket not connected, cannot send message");
      return false;
    }
  }, []);

  const reconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    setReconnectAttempts(0);
    connect();
  }, [connect]);

  return {
    sendMessage,
    isConnected,
    connectionError,
    reconnect,
    reconnectAttempts,
  };
}
