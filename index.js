const WebSocket = require("ws");
const http = require("http");

const server = http.createServer((req, res) => {
    res.writeHead(200);
    res.end("Brainrot WS Server Running");
});

const wss = new WebSocket.Server({ server });

// Store server data sent by collectors
let serverData = {};

wss.on("connection", (ws) => {
    // Send current data to new connection
    ws.send(JSON.stringify({ type: "init", data: serverData }));

    ws.on("message", (msg) => {
        try {
            const parsed = JSON.parse(msg);

            // Collector sending server data
            if (parsed.type === "update") {
                serverData[parsed.jobId] = {
                    jobId: parsed.jobId,
                    brainrotName: parsed.brainrotName,
                    valuePerSec: parsed.valuePerSec,
                    players: parsed.players,
                    maxPlayers: parsed.maxPlayers,
                    updatedAt: Date.now()
                };
                // Broadcast update to all UI clients
                wss.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify({ type: "update", server: serverData[parsed.jobId] }));
                    }
                });
            }

            // Remove stale servers older than 3 minutes
            const now = Date.now();
            for (const id in serverData) {
                if (now - serverData[id].updatedAt > 180000) {
                    delete serverData[id];
                }
            }

        } catch (e) {}
    });

    ws.on("close", () => {});
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});
