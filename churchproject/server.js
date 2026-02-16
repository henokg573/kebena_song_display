const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Configure multer for file storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, "..", "public", "plugin", "wallpaper", "data"))
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname)
    }
})

const upload = multer({ storage: storage })

const publicRoot = path.join(__dirname, "..", "public");
app.use(
    "/assets",
    express.static(path.join(publicRoot, "plugin", "lyric", "build", "assets")),
);

let lastData = {}; // store the last sent JSON
let lastWallpaper = {};
const lastSongStateByRoom = new Map();
// let lastSetData = {};

// io connect
io.on("connection", (socket) => {
    const roomId = String(socket.handshake.query?.roomId || "default");
    socket.join(roomId);
    console.log("User connected", { roomId });

    socket.emit("receiveData", lastData);
    socket.emit("receiveWallpaper", lastWallpaper);
    if (lastSongStateByRoom.has(roomId)) {
        socket.emit("songEvent", {
            type: "song_state",
            data: lastSongStateByRoom.get(roomId),
        });
    }

    socket.on("sendData", (data) => {
        lastData = data;
        console.log("Received data:", data);
        io.to(roomId).emit("receiveData", data);
    });

    socket.on("songEvent", (message) => {
        if (!message || !message.type) return;
        const current = lastSongStateByRoom.get(roomId) || {
            song: null,
            currentSlide: 0,
        };

        switch (message.type) {
            case "select_song":
                lastSongStateByRoom.set(roomId, {
                    song: message.data?.song || null,
                    currentSlide: message.data?.slideIndex ?? 0,
                });
                break;
            case "change_slide":
                lastSongStateByRoom.set(roomId, {
                    ...current,
                    currentSlide: message.data?.slideIndex ?? current.currentSlide,
                });
                break;
            case "clear_song":
                lastSongStateByRoom.delete(roomId);
                break;
        }

        io.to(roomId).emit("songEvent", message);
    });

    socket.on("messageSend", (data) => {
        io.to(roomId).emit("messageReceive", data);
    });

    socket.on("sendWallpaper", (data) => {
        lastWallpaper = data;
        io.to(roomId).emit("receiveWallpaper", data);
    });

    socket.on("disconnect", () => console.log("User disconnected"));
});

app.get("/api/wallpapers", (req, res) => {
    const directoryPath = path.join(publicRoot, "plugin", "wallpaper", "data");
    fs.readdir(directoryPath, (err, files) => {
        if (err) {
            return res.status(500).send("Unable to scan directory: " + err);
        }
        res.json(files);
    });
});

app.post("/api/upload_wallpaper", upload.single('wallpaper'), (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }
    res.json({ message: 'File uploaded successfully', filename: req.file.filename });
});

// Serve the built lyric app for all /plugin/lyric routes (except build assets)
app.get(/^\/plugin\/lyric(\/(?!build\/).*)?$/, (req, res) => {
    res.sendFile(
        path.join(publicRoot, "plugin", "lyric", "build", "index.html"),
    );
});

app.get(/^\/plugin\/lyric\/build\/.*$/, (req, res) => {
    res.sendFile(
        path.join(publicRoot, "plugin", "lyric", "build", "index.html"),
    );
});

// Serve other static files after lyric routing to avoid dev index.html overrides
app.use(express.static(publicRoot));

const PORT = 4000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));