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
const TOKEN_TTL_SECONDS = 90;

const dataDir = path.join(__dirname, "data");
const logFile = path.join(dataDir, "events.jsonl");
fs.mkdirSync(dataDir, { recursive: true });

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

function safeText(value, max = 300) {
  return String(value || "").slice(0, max);
}

function writeEvent(type, req, extra = {}) {
  const event = {
    type,
    at: new Date().toISOString(),
    ip: safeText(req.headers["x-forwarded-for"] || req.socket.remoteAddress, 120),
    userAgent: safeText(req.headers["user-agent"], 300),
    ...extra
  };

  fs.appendFile(logFile, JSON.stringify(event) + "\n", () => {});
}

function createSignedTicket(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", QR_SECRET)
    .update(body)
    .digest("base64url");

  return `${body}.${signature}`;
}

function verifySignedTicket(ticket) {
  const [body, signature] = String(ticket || "").split(".");
  if (!body || !signature) return null;

  const expected = crypto
    .createHmac("sha256", QR_SECRET)
    .update(body)
    .digest("base64url");

  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) {
    return null;
  }

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (!payload.exp || Date.now() > payload.exp) return null;
  return payload;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, version: "2.0.0" });
});

app.post("/api/scan", (req, res) => {
  const code = safeText(req.body?.code, 300);
  const loginUrl = safeText(req.body?.loginUrl, 700);
  const dst = safeText(req.body?.dst || "http://neverssl.com/", 700);

  if (code !== QR_SECRET) {
    writeEvent("scan_rejected", req);
    return res.status(401).json({ ok: false, message: "Invalid QR" });
  }

  if (!/^https?:\/\//i.test(loginUrl)) {
    return res.status(400).json({ ok: false, message: "Missing hotspot login URL" });
  }

  const ticket = createSignedTicket({
    loginUrl,
    dst,
    exp: Date.now() + TOKEN_TTL_SECONDS * 1000,
    nonce: crypto.randomUUID()
  });

  writeEvent("scan_verified", req);
  res.json({ ok: true, ticket });
});

app.post("/api/access", (req, res) => {
  const payload = verifySignedTicket(req.body?.ticket);

  if (!payload) {
    writeEvent("ticket_rejected", req);
    return res.status(401).json({ ok: false, message: "Ticket expired or invalid" });
  }

  writeEvent("access_granted", req, { dst: safeText(payload.dst, 250) });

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
    rows = fs.readFileSync(logFile, "utf8")
      .split("\n")
      .filter(Boolean)
      .slice(-500)
      .map(line => JSON.parse(line));
  } catch (_) {}

  const today = new Date().toISOString().slice(0, 10);
  const todayRows = rows.filter(row => row.at?.startsWith(today));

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

app.get("/admin", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.listen(PORT, () => {
  console.log(`Infinity WiFi V2 running on port ${PORT}`);
});
