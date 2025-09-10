const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.static("public"));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

let profiles = {}; // {profileId: socketId}

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Register profile
  socket.on("register-profile", (profileId) => {
    profiles[profileId] = socket.id;
    io.emit("profiles-update", Object.keys(profiles));
    console.log("Profile registered:", profileId);
  });

  // Handle WebRTC offer
  socket.on("webrtc-offer", ({ to, offer }) => {
    if (profiles[to]) {
      io.to(profiles[to]).emit("webrtc-offer", { from: socket.id, offer });
    }
  });

  // Handle WebRTC answer
  socket.on("webrtc-answer", ({ to, answer }) => {
    io.to(to).emit("webrtc-answer", { from: socket.id, answer });
  });

  // Handle ICE candidates
  socket.on("webrtc-ice-candidate", ({ to, candidate }) => {
    io.to(to).emit("webrtc-ice-candidate", { from: socket.id, candidate });
  });

  // Disconnect
  socket.on("disconnect", () => {
    for (let profileId in profiles) {
      if (profiles[profileId] === socket.id) {
        delete profiles[profileId];
        console.log("Profile removed:", profileId);
      }
    }
    io.emit("profiles-update", Object.keys(profiles));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
