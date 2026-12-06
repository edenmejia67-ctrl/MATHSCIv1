const express = require("express");
const http = require("http");
const os = require("os");
const QRCode = require("qrcode");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = Number(process.env.PORT || 3000);
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
app.use(express.static("public"));

const sessions = new Map();
function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
function getLanAddress() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "localhost";
}

io.on("connection", socket => {
  socket.on("host:create", async (_, reply) => {
    let code = makeCode();
    while (sessions.has(code)) code = makeCode();
    const ip = getLanAddress();
    const controllerUrl = PUBLIC_URL
      ? `${PUBLIC_URL}/controller.html?code=${code}`
      : `http://${ip}:${PORT}/controller.html?code=${code}`;
    const qr = await QRCode.toDataURL(controllerUrl, { margin: 1, width: 240 });
    sessions.set(code, { hostId: socket.id, controllerId: null, game: null, active: false });
    socket.join(`host:${code}`);
    reply({ code, ip, port: PORT, controllerUrl, qr });
  });

  socket.on("controller:join", ({ code }, reply) => {
    const session = sessions.get(String(code || "").toUpperCase());
    if (!session) return reply({ ok: false, message: "Code not found. Ask the facilitator for a new QR code." });
    if (session.controllerId && session.controllerId !== socket.id) {
      return reply({ ok: false, message: "A controller is already connected to this game." });
    }
    session.controllerId = socket.id;
    socket.join(`host:${String(code).toUpperCase()}`);
    socket.data.code = String(code).toUpperCase();
    io.to(session.hostId).emit("controller:status", { connected: true });
    reply({ ok: true });
  });

  socket.on("host:rejoin", ({ code }, reply) => {
    const s = sessions.get(code);
    if (!s) return reply({ ok: false });
    clearTimeout(s.timer);
    s.hostId = socket.id;
    socket.join(`host:${code}`);
    reply({ ok: true, connected: !!s.controllerId });
  });

  socket.on("host:game", ({ code, game, active }) => {
    const s = sessions.get(code);
    if (!s || s.hostId !== socket.id) return;
    s.game = game;
    s.active = !!active;
    io.to(`host:${code}`).emit("game:state", { game, active: s.active });
  });

  socket.on("controller:input", ({ action, pressed }) => {
    const code = socket.data.code;
    const s = sessions.get(code);
    if (!s || !s.active || s.controllerId !== socket.id) return;
    io.to(s.hostId).emit("game:input", { action, pressed: !!pressed });
  });

  socket.on("host:reset", ({ code }) => {
    const s = sessions.get(code);
    if (!s || s.hostId !== socket.id) return;
    io.to(`host:${code}`).emit("game:state", { game: null, active: false });
    s.game = null; s.active = false;
  });

  socket.on("disconnect", () => {
    const code = socket.data.code;
    if (code && sessions.has(code)) {
      const s = sessions.get(code);
      if (s.controllerId === socket.id) {
        s.controllerId = null;
        io.to(s.hostId).emit("controller:status", { connected: false });
      }
    }
    for (const [key, s] of sessions) {
      if (s.hostId === socket.id) {
        // shortcut: 10 min grace, in-memory only; use a shared store if you run more than one instance
        s.timer = setTimeout(() => sessions.delete(key), 10 * 60 * 1000);
      }
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`NEUROCADE running at http://localhost:${PORT}`);
  console.log("Connect the laptop and phones to the same Wi-Fi network.");
});
