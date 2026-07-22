const keyInput = document.getElementById("adminKey");
const message = document.getElementById("message");

async function loadStats() {
  const key = keyInput.value.trim();
  if (!key) {
    message.textContent = "ADMIN_KEY লিখুন।";
    return;
  }

  message.textContent = "Loading...";

  try {
    const response = await fetch("/api/admin/stats", {
      headers: { "x-admin-key": key }
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error();

    document.getElementById("verified").textContent = data.today.verified;
    document.getElementById("granted").textContent = data.today.granted;
    document.getElementById("rejected").textContent = data.today.rejected;

    document.getElementById("eventList").innerHTML = data.recent.map(event => `
      <div class="event">
        <time>${new Date(event.at).toLocaleString()}</time>
        <div><strong>${event.type}</strong><br><small>${event.ip || ""}</small></div>
      </div>
    `).join("");

    document.getElementById("stats").classList.remove("hidden");
    document.getElementById("events").classList.remove("hidden");
    message.textContent = "";
    sessionStorage.setItem("infinityAdminKey", key);
  } catch {
    message.textContent = "ADMIN_KEY ভুল অথবা Server response পাওয়া যায়নি।";
  }
}

keyInput.value = sessionStorage.getItem("infinityAdminKey") || "";
document.getElementById("load").addEventListener("click", loadStats);
document.getElementById("refresh").addEventListener("click", loadStats);
