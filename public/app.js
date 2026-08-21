const $ = (id) => document.getElementById(id);

function formatDuration(seconds) {
  seconds = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatDate(ts) {
  if (!ts) return "กำลังเล่น";
  return new Date(ts * 1000).toLocaleString("th-TH", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

async function loadDashboard() {
  const userId = $("userId").value.trim();
  if (!userId) return;

  $("status").textContent = "กำลังโหลด...";

  try {
    const res = await fetch(`/api/dashboard?userId=${encodeURIComponent(userId)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "โหลดข้อมูลไม่สำเร็จ");

    $("total").textContent = formatDuration(data.totalToday);
    $("games").textContent = data.gamesToday;
    $("last").textContent = data.recent.length
      ? formatDuration(data.recent[0].duration)
      : "—";

    $("gamesList").innerHTML = data.today.length
      ? data.today.map(game => `
        <div class="game">
          <div>
            <div class="game-name">🎮 ${escapeHtml(game.gameName)}</div>
            <div class="meta">PlaceId: ${escapeHtml(game.placeId)} · ${game.sessions} session</div>
          </div>
          <div class="duration">${formatDuration(game.seconds)}</div>
        </div>
      `).join("")
      : `<div class="empty">วันนี้ยังไม่มีข้อมูลการเล่น</div>`;

    $("history").innerHTML = data.recent.length
      ? data.recent.map(row => `
        <div class="history-row">
          <div>
            <b>${escapeHtml(row.gameName)}</b>
            <div class="meta">${formatDate(row.startedAt)}</div>
          </div>
          <span>${formatDuration(row.duration)}</span>
          <span>${row.endedAt ? "จบแล้ว" : "กำลังเล่น"}</span>
        </div>
      `).join("")
      : `<div class="empty">ยังไม่มีประวัติ</div>`;

    $("status").textContent = `UserId: ${userId}`;
    localStorage.setItem("robloxUserId", userId);
  } catch (err) {
    $("status").textContent = "เกิดข้อผิดพลาด";
    $("gamesList").innerHTML = `<div class="empty">${escapeHtml(err.message)}</div>`;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[c]));
}

$("load").addEventListener("click", loadDashboard);
$("refresh").addEventListener("click", loadDashboard);
$("userId").addEventListener("keydown", e => {
  if (e.key === "Enter") loadDashboard();
});

const saved = localStorage.getItem("robloxUserId");
if (saved) {
  $("userId").value = saved;
  loadDashboard();
    }
  
