
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("."));

const rooms = new Map();

io.on("connection", (socket) => {
  socket.on("joinRoom", ({ roomCode, name, skin }) => {
    if (
      typeof roomCode !== "string" ||
      typeof name !== "string" ||
      roomCode.length > 20 ||
      name.length > 20
    ) return;

    const code = roomCode.trim().toUpperCase();
    if (!code) return;

    socket.join(code);
    socket.data.room = code;
    socket.data.name = name;
    socket.data.skin = skin || "#28b9ed";

    if (!rooms.has(code)) rooms.set(code, new Map());

    rooms.get(code).set(socket.id, {
      id: socket.id,
      name,
      skin: socket.data.skin,
      x: 0,
      y: 0,
      z: 0
    });

    socket.emit("joined", {
      roomCode: code,
      players: [...rooms.get(code).values()]
    });

    socket.to(code).emit("playerJoined", {
      id: socket.id,
      name,
      skin: socket.data.skin
    });
  });

  socket.on("move", (position) => {
    const code = socket.data.room;
    if (!code || !rooms.has(code)) return;

    if (!position ||
        ![position.x, position.y, position.z].every(Number.isFinite)) return;

    const player = rooms.get(code).get(socket.id);
    if (!player) return;

    player.x = Math.max(-500, Math.min(500, position.x));
    player.y = Math.max(-50, Math.min(100, position.y));
    player.z = Math.max(-500, Math.min(500, position.z));

    socket.to(code).emit("playerMoved", {
      id: socket.id,
      x: player.x,
      y: player.y,
      z: player.z
    });
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    if (!code || !rooms.has(code)) return;

    rooms.get(code).delete(socket.id);
    io.to(code).emit("playerLeft", socket.id);

    if (rooms.get(code).size === 0) rooms.delete(code);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("MOHAMMED WORLD server running on " + PORT);
});
