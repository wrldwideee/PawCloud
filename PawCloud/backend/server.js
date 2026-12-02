const http = require("node:http");
const { DataStore } = require("./src/store");
const { createRouter } = require("./src/router");

const PORT = Number.parseInt(process.env.PORT || "3001", 10);
const HOST = process.env.HOST || "0.0.0.0";

function createAppServer(dbPath) {
  const store = new DataStore(dbPath);
  const router = createRouter(store);
  return http.createServer(router);
}

if (require.main === module) {
  const server = createAppServer();
  server.listen(PORT, HOST, () => {
    console.log(`PawCloud Backend HTTP server berjalan di http://localhost:${PORT}`);
  });
}

module.exports = { createAppServer };
