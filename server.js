const express = require("express");
const helmet = require("helmet");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const QR_SECRET = process.env.QR_SECRET || "INFINITY_WIFI_2026_A7X9K2";
const HOTSPOT_USER = process.env.HOTSPOT_USER || "test";
const HOTSPOT_PASSWORD = process.env.HOTSPOT_PASSWORD || "123456";
const ADMIN_KEY = process.env.ADMIN_KEY || "change-this-admin-key";
const TOKEN_TTL_MS = 90 * 1000;

const LOG_FILE = path.join(__dirname, "events.jsonl");

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/style.css", (_req, res) => res.sendFile(path.join(__dirname, "style.css")));
app.get("/app.js", (_req, res) => res.sendFile(path.join(__dirname, "app.js")));
app.get("/admin", (_req, res) => res.sendFile(path.join(__dirname, "admin.html")));
app.get("/admin.css", (_req, res) => res.sendFile(path.join(__dirname, "admin.css")));
app.get("/admin.js", (_req, res) => res.sendFile(path.join(__dirname, "admin.js")));

app.get("/health", (_req, res) => {
  res.json({ ok: true, version: "3.0.0" });
});

function clean(value, max = 500) {
  return String(value || "").slice(0, max);
}

function logEvent(type, req, extra = {}) {
  const row = {
    type,
    at: new Date().toISOString(),
    ip: clean(req.headers["x-forwarded-for"] || req.socket.remoteAddress, 120),
    userAgent: clean(req.headers["user-agent"], 300),
    ...extra
  };
  fs.appendFile(LOG_FILE, JSON.stringify(row) + "\n", () => {});
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", QR_SECRET)
    .update(body)
    .digest("base64url");
  return `${body}.${signature}`;
}

function verify(ticket) {
  try {
    const [body, signature] = String(ticket || "").split(".");
    if (!body || !signature) return null;

    const expected = crypto
      .createHmac("sha256", QR_SECRET)
      .update(body)
      .digest("base64url");

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

app.post("/api/scan", (req, res) => {
  const code = clean(req.body?.code, 300);
  const loginUrl = clean(req.body?.loginUrl, 800);
  const dst = clean(req.body?.dst || "http://neverssl.com/", 800);

  if (code !== QR_SECRET) {
    logEvent("scan_rejected", req);
    return res.status(401).json({ ok: false, message: "Invalid QR" });
  }

  if (!/^https?:\/\//i.test(loginUrl)) {
    return res.status(400).json({ ok: false, message: "Missing hotspot login URL" });
  }

  const ticket = sign({
    loginUrl,
    dst,
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomUUID()
  });

  logEvent("scan_verified", req);
  res.json({ ok: true, ticket });
});

app.post("/api/access", (req, res) => {
  const payload = verify(req.body?.ticket);

  if (!payload) {
    logEvent("ticket_rejected", req);
    return res.status(401).json({ ok: false, message: "Expired or invalid ticket" });
  }

  logEvent("access_granted", req, { dst: clean(payload.dst, 250) });

  res.json({
    ok: true,
    loginUrl: payload.loginUrl,
    dst: payload.dst,
    username: HOTSPOT_USER,
    password: HOTSPOT_PASSWORD
  });
});

app.get("/api/admin/stats", (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    return res.status(401).json({ ok: false });
  }

  let rows = [];
  try {
    rows = fs.readFileSync(LOG_FILE, "utf8")
      .split("\n")
      .filter(Boolean)
      .slice(-500)
      .map(line => JSON.parse(line));
  } catch {}

  const today = new Date().toISOString().slice(0, 10);
  const todayRows = rows.filter(x => x.at?.startsWith(today));

  res.json({
    ok: true,
    today: {
      verified: todayRows.filter(x => x.type === "scan_verified").length,
      granted: todayRows.filter(x => x.type === "access_granted").length,
      rejected: todayRows.filter(x => x.type.includes("rejected")).length
    },
    recent: rows.slice(-30).reverse()
  });
});

app.use((_req, res) => {
  res.status(404).send("Page not found");
});

app.listen(PORT, () => {
  console.log(`Infinity WiFi Final running on port ${PORT}`);
});
