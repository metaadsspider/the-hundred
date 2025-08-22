import express from "express";
import fetch from "node-fetch";

const app = express();
const PORT = process.env.PORT || 3000;

// Basic CORS for browser use
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Simple in-memory cache to avoid hammering the source
const CACHE_TTL_MS = parseInt(process.env.CACHE_TTL_MS || "10000", 10); // 10s default
const cache = new Map(); // key -> { expires, value }

function setCache(key, value) {
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
}
function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function parseToss(data) {
  // Try several likely shapes
  const winner =
    data?.toss?.winner ||
    data?.matchHeader?.tossResults?.tossWinnerName ||
    data?.tossWinner ||
    null;

  const decision =
    data?.toss?.decision ||
    data?.matchHeader?.tossResults?.decision ||
    data?.tossDecision ||
    null;

  return { winner, decision };
}

async function fetchHundredLatest(matchId) {
  const url = `https://matches.thehundred.com/${matchId}/latest`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "application/json,text/plain,*/*"
    }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstream error ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    usage: "GET /toss/:matchId  |  Example: /toss/112187",
    example: "/toss/112187",
    params: {
      matchId: "The Hundred match ID (from matches.thehundred.com URL)"
    },
    query: {
      nocache: "Set to 1 to bypass cache"
    }
  });
});

app.get("/toss/:matchId", async (req, res) => {
  const { matchId } = req.params;
  const nocache = req.query.nocache === "1";

  const cacheKey = `hundred:${matchId}`;
  if (!nocache) {
    const hit = getCache(cacheKey);
    if (hit) return res.json(hit);
  }

  try {
    const data = await fetchHundredLatest(matchId);
    const { winner, decision } = parseToss(data);

    const text = (winner && decision)
      ? `${winner} won the toss and chose to ${decision}`
      : "Toss not available yet";

    const payload = {
      source: "matches.thehundred.com",
      matchId,
      toss: { winner, decision },
      text
    };

    setCache(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: "Failed to fetch toss from source",
      details: err.message.slice(0, 300),
      matchId
    });
  }
});

// Optional: support /toss?matchId=XXXX
app.get("/toss", (req, res) => {
  const { matchId } = req.query;
  if (!matchId) {
    return res.status(400).json({ error: "Provide matchId param or use /toss/:matchId" });
  }
  res.redirect(302, `/toss/${encodeURIComponent(matchId)}${req.query.nocache ? "?nocache=1" : ""}`);
});

app.listen(PORT, () => {
  console.log(`Toss API running on http://localhost:${PORT}`);
});
