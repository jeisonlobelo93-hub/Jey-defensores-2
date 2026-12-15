// Servidor Autoritativo Node.js + WebSockets (30 ticks/s)
// Jey y los Defensores de los Reinos Dos - Jey Lo Velo Studio
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const TICK_RATE = 30;

const rooms = {
  "Santuario Real": { biome: "Santuario Real", players: new Map() },
  "Grieta Abisal": { biome: "Grieta Abisal", players: new Map() },
  "Bosque Silvano": { biome: "Bosque Silvano", players: new Map() },
  "Ciudadela Volcánica": { biome: "Ciudadela Volcánica", players: new Map() }
};

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, studio: "Jey Lo Velo Studio", tickRate: TICK_RATE }));
  }
  const filePath = path.join(__dirname, "index.html");
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      return res.end("Error cargando portal");
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(content);
  });
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  const playerId = "p_" + Math.random().toString(36).slice(2, 9);
  let currentRoom = "Santuario Real";

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "PING") {
        ws.send(JSON.stringify({ type: "PONG", t: msg.t }));
      } else if (msg.type === "JOIN_ROOM") {
        rooms[currentRoom]?.players.delete(playerId);
        currentRoom = rooms[msg.biome] ? msg.biome : "Santuario Real";
        const isJey = msg.player === "Jey Lo Velo";
        rooms[currentRoom].players.set(playerId, {
          id: playerId,
          name: msg.player || "Defensor",
          x: 0,
          y: 0,
          hp: 100,
          aiGuideEnabled: isJey
        });
        ws.send(JSON.stringify({ type: "JOINED", playerId, biome: currentRoom, aiGuideEnabled: isJey }));
      } else if (msg.type === "MOVE") {
        const p = rooms[currentRoom]?.players.get(playerId);
        if (p) {
          p.x = Math.max(-1000, Math.min(1000, Number(msg.x) || 0));
          p.y = Math.max(-1000, Math.min(1000, Number(msg.y) || 0));
        }
      }
    } catch (_) {}
  });

  ws.on("close", () => {
    rooms[currentRoom]?.players.delete(playerId);
  });
});

setInterval(() => {
  for (const [biome, room] of Object.entries(rooms)) {
    if (room.players.size === 0) continue;
    const snapshot = JSON.stringify({
      type: "STATE",
      biome,
      players: Array.from(room.players.values())
    });
    wss.clients.forEach((client) => {
      if (client.readyState === 1) client.send(snapshot);
    });
  }
}, 1000 / TICK_RATE);

server.listen(PORT, () => {
  console.log(`Servidor Jey Lo Velo Studio activo en puerto ${PORT}`);
});
