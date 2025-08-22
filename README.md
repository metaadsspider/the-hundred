# Toss API (Multi-match)

A tiny Node.js API to fetch **toss winner & decision** for The Hundred matches and serve it with CORS enabled.

## Endpoints
- `GET /` → usage/help
- `GET /toss/:matchId` → returns toss info for the given match
- `GET /toss?matchId=112187` → query param variant

### Example
```
/toss/112187
```
Response:
```json
{
  "source": "matches.thehundred.com",
  "matchId": "112187",
  "toss": { "winner": "Team A", "decision": "bat" },
  "text": "Team A won the toss and chose to bat"
}
```

> Note: The upstream may block requests without a modern User-Agent. This server sets one.

## Deploy

### Render / Railway
1. Push this folder to a GitHub repo.
2. Create a new **Web Service** from the repo.
3. Set **Build** to auto and **Start Command**: `npm start`.
4. After deploy, your API will be at `https://your-app.onrender.com/toss/112187`

### Vercel
1. Keep `vercel.json` in the root.
2. Run:
   ```bash
   vercel
   ```
3. Then call `https://your-vercel-app.vercel.app/toss/112187`

## Frontend Example
```html
<div id="toss">Loading toss...</div>
<script>
async function loadToss() {
  const res = await fetch("https://YOUR_API_HOST/toss/112187");
  const data = await res.json();
  document.getElementById("toss").innerText = data.text || "No toss yet";
}
loadToss();
setInterval(loadToss, 15000);
</script>
```

## Config
- `CACHE_TTL_MS` (env) – cache duration in ms (default 10000). Add to your platform env if needed.
