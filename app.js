const scanButton = document.getElementById("scanButton");
const cancelButton = document.getElementById("cancelButton");
const cameraPanel = document.getElementById("cameraPanel");
const statusBox = document.getElementById("status");
const hotspotForm = document.getElementById("hotspotForm");

const params = new URLSearchParams(location.search);
const loginUrl = params.get("login");
const dst = params.get("dst") || "http://neverssl.com/";

let scanner = null;
let busy = false;

function setStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${type}`.trim();
}

async function stopCamera() {
  if (!scanner) return;
  try { await scanner.stop(); } catch {}
  try { await scanner.clear(); } catch {}
  scanner = null;
}

async function beginScan() {
  if (!loginUrl) {
    setStatus("এই পেজটি MikroTik Wi-Fi থেকে খুলুন।", "error");
    return;
  }

  if (!window.isSecureContext) {
    setStatus("ক্যামেরা চালাতে HTTPS প্রয়োজন।", "error");
    return;
  }

  scanButton.classList.add("hidden");
  cameraPanel.classList.remove("hidden");
  setStatus("Camera চালু হচ্ছে...");

  scanner = new Html5Qrcode("reader");

  try {
    await scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
      onScan,
      () => {}
    );
    setStatus("দোকানের QR কোডটি ক্যামেরার সামনে ধরুন।");
  } catch {
    await stopCamera();
    cameraPanel.classList.add("hidden");
    scanButton.classList.remove("hidden");
    setStatus("Camera permission Allow করুন।", "error");
  }
}

async function onScan(code) {
  if (busy) return;
  busy = true;
  setStatus("QR যাচাই করা হচ্ছে...");
  await stopCamera();

  try {
    const verifyResponse = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, loginUrl, dst })
    });

    const verified = await verifyResponse.json();
    if (!verifyResponse.ok || !verified.ok) throw new Error();

    setStatus("✓ QR Verified — Connecting...", "success");

    const accessResponse = await fetch("/api/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket: verified.ticket })
    });

    const access = await accessResponse.json();
    if (!accessResponse.ok || !access.ok) throw new Error();

    hotspotForm.action = access.loginUrl;
    document.getElementById("username").value = access.username;
    document.getElementById("password").value = access.password;
    document.getElementById("dst").value = access.dst;

    setTimeout(() => hotspotForm.submit(), 800);
  } catch {
    busy = false;
    cameraPanel.classList.add("hidden");
    scanButton.classList.remove("hidden");
    setStatus("সঠিক QR পাওয়া যায়নি। আবার চেষ্টা করুন।", "error");
  }
}

scanButton.addEventListener("click", beginScan);

cancelButton.addEventListener("click", async () => {
  busy = false;
  await stopCamera();
  cameraPanel.classList.add("hidden");
  scanButton.classList.remove("hidden");
  setStatus("");
});
