const express = require("express");
const helmet = require("helmet");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const QR_SECRET = process.env.QR_SECRET || "INFINITY_WIFI_2026_A7X9K2";
const HOTSPOT_USER = process.env.HOTSPOT_USER || "test";
const HOTSPOT_PASSWORD = process.env.HOTSPOT_PASSWORD || "123456";

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/verify", (req, res) => {
  const { code, loginUrl, dst } = req.body || {};

  if (!code || code !== QR_SECRET) {
    return res.status(401).json({
      ok: false,
      message: "Invalid QR code",
    });
  }

  if (!loginUrl || !/^https?:\/\//i.test(loginUrl)) {
    return res.status(400).json({
      ok: false,
      message: "Hotspot login address পাওয়া যায়নি",
    });
  }

  return res.json({
    ok: true,
    loginUrl,
    dst: dst || "http://neverssl.com/",
    username: HOTSPOT_USER,
    password: HOTSPOT_PASSWORD,
  });
});

app.listen(PORT, () => {
  console.log(`Infinity WiFi server running on port ${PORT}`);
});
