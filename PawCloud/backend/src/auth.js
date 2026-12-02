const crypto = require("node:crypto");

const sessions = new Map();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createToken(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, {
    userId: user.id,
    email: user.email,
    namaLengkap: user.namaLengkap,
    peran: user.peran,
    createdAt: Date.now(),
  });
  return token;
}

function getSessionFromRequest(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return sessions.get(token) || null;
}

function revokeToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  return sessions.delete(token);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    namaLengkap: user.namaLengkap,
    email: user.email,
    nomorTelepon: user.nomorTelepon,
    peran: user.peran,
  };
}

module.exports = {
  hashPassword,
  verifyPassword,
  createToken,
  getSessionFromRequest,
  revokeToken,
  sanitizeUser,
};
