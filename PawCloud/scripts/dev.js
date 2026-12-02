const { spawn } = require("node:child_process");
const path = require("node:path");

const rootDir = path.join(__dirname, "..");

const backend = spawn(process.execPath, [path.join(rootDir, "backend", "server.js")], {
  stdio: "inherit",
});

const frontend = spawn(process.execPath, [path.join(rootDir, "frontend", "server.js")], {
  stdio: "inherit",
});

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
