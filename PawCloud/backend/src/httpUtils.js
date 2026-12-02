const MAX_BODY_SIZE = 1024 * 1024; // 1 MB

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function sendJson(res, statusCode, payload) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendError(res, statusCode, message, details = null) {
  const payload = { success: false, message };
  if (details) payload.details = details;
  sendJson(res, statusCode, payload);
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        reject(new Error("Payload terlalu besar"));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });

    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Format JSON tidak valid"));
      }
    });

    req.on("error", (err) => reject(err));
  });
}

function matchRoute(pathname, pattern) {
  const pathParts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const patternParts = pattern.replace(/\/+$/, "").split("/").filter(Boolean);

  if (pathParts.length !== patternParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const pPart = patternParts[i];
    const uPart = pathParts[i];
    if (pPart.startsWith(":")) {
      params[pPart.slice(1)] = decodeURIComponent(uPart);
    } else if (pPart !== uPart) {
      return null;
    }
  }
  return params;
}

module.exports = {
  setCorsHeaders,
  sendJson,
  sendError,
  parseJsonBody,
  matchRoute,
};
