const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.TRACKER_API_KEY || "change-me";

const db = new Database("activity.db");
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  place_id TEXT NOT NULL,
  game_name TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  ended_at INTEGER,
  duration INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_started
ON sessions(user_id, started_at);
`);

app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  if (req.get("x-tracker-key") !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

const insertSession = db.prepare(`
  INSERT INTO sessions
  (user_id, username, place_id, game_name, started_at, last_seen, duration)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const updateSession = db.prepare(`
  UPDATE sessions
  SET last_seen = ?, duration = ?, username = ?, game_name = ?
  WHERE id = ?
`);

app.post("/api/session/start", auth, (req, res) => {
  const { userId, username, placeId, gameName, startedAt } = req.body || {};

  if (!userId || !username || !placeId || !gameName || !Number.isFinite(startedAt)) {
    return res.status(400).json({ error: "Missing or invalid fields" });
  }

  const now = Math.floor(Date.now() / 1000);
  const start = Math.min(Math.max(Math.floor(startedAt), now - 86400), now + 60);

  const result = insertSession.run(
    String(userId),
    String(username).slice(0, 100),
    String(placeId),
    String(gameName).slice(0, 200),
    start,
    now,
    Math.max(0, now - start)
  );

  res.json({ ok: true, sessionId: result.lastInsertRowid });
});

app.post("/api/session/update", auth, (req, res) => {
  const { sessionId, userId, username, gameName, duration } = req.body || {};

  if (!sessionId || !userId || !Number.isFinite(duration)) {
    return res.status(400).json({ error: "Missing or invalid fields" });
  }

  const session = db.prepare(
    "SELECT id FROM sessions WHERE id = ? AND user_id = ?"
  ).get(sessionId, String(userId));

  if (!session) return res.status(404).json({ error: "Session not found" });

  const now = Math.floor(Date.now() / 1000);
  updateSession.run(
    now,
    Math.max(0, Math.floor(duration)),
    String(username || "Unknown").slice(0, 100),
    String(gameName || "Unknown").slice(0, 200),
    sessionId
  );

  res.json({ ok: true });
});

app.post("/api/session/end", auth, (req, res) => {
  const { sessionId, userId, duration } = req.body || {};

  if (!sessionId || !userId || !Number.isFinite(duration)) {
    return res.status(400).json({ error: "Missing or invalid fields" });
  }

  const now = Math.floor(Date.now() / 1000);
  const result = db.prepare(`
    UPDATE sessions
    SET ended_at = ?, last_seen = ?, duration = ?
    WHERE id = ? AND user_id = ?
  `).run(now, now, Math.max(0, Math.floor(duration)), sessionId, String(userId));

  if (!result.changes) return res.status(404).json({ error: "Session not found" });

  res.json({ ok: true });
});

app.get("/api/dashboard", (req, res) => {
  const userId = String(req.query.userId || "");
  if (!userId) return res.status(400).json({ error: "userId is required" });

  const since = Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);

  const today = db.prepare(`
    SELECT
      game_name AS gameName,
      place_id AS placeId,
      SUM(duration) AS seconds,
      COUNT(*) AS sessions
    FROM sessions
    WHERE user_id = ? AND started_at >= ?
    GROUP BY place_id, game_name
    ORDER BY seconds DESC
  `).all(userId, since);

  const recent = db.prepare(`
    SELECT id, username, game_name AS gameName, place_id AS placeId,
           started_at AS startedAt, ended_at AS endedAt, duration
    FROM sessions
    WHERE user_id = ?
    ORDER BY started_at DESC
    LIMIT 50
  `).all(userId);

  const totalToday = today.reduce((sum, row) => sum + row.seconds, 0);

  res.json({
    userId,
    totalToday,
    gamesToday: today.length,
    today,
    recent
  });
});

app.listen(PORT, () => {
  console.log(`Roblox Activity Tracker running on http://localhost:${PORT}`);
});
