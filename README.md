# Brick Breaker Quest

Brick Breaker Quest is a full-stack arcade game project. The frontend includes
a responsive level map, locally persisted level progression, and Phaser Arcade
Physics gameplay. A level is completed when all its bricks are cleared.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Game engine:** Phaser 3.90.0
- **State and animation:** Zustand, Framer Motion
- **Backend:** Node.js, Express, TypeScript
- **Database:** MongoDB with Mongoose connection utility
- **Authentication:** VELoop-provided integration (not implemented here)

## Project structure

```text
client/
  src/
    components/       # Shared layout, game stats, Phaser host
    config/           # Central game name
    game/
      scenes/         # Phaser gameplay and collision handling
      levels.ts       # Available levels
    pages/            # Home and game screens
    services/api/     # Reserved for API services
    store/            # Zustand application state
server/
  src/
    config/           # Environment and Mongoose connection utility
    controllers/
    routes/
    models/
    services/
```

## Run locally

Use a Node.js release supported by the installed Vite version. Install and run
the backend in one terminal:

```powershell
Set-Location .\server
npm ci
Copy-Item .env.example .env
npm run dev
```

Install and run the frontend from the workspace root in a second terminal:

```powershell
Set-Location .\client
npm ci
npm run dev
```

Vite proxies `/api` requests to the Express server on port 3000. The backend
provides `GET /api/health`. MongoDB is not required for the current endpoint;
`MONGODB_URI` is provided as a starting point for the later database
integration.

Level progress is saved in browser local storage. The first level is available
at the start; clearing all bricks unlocks the next level. The twelve levels use
distinct layouts with increasing brick density, brick health, and ball speed.
Stronger bricks display their remaining health; hits and clears award score.
Each level starts with three lives and zero moves. Every launch increments the
total move count; moves are unlimited and never end a level. A life is lost
only when the entire active ball group is lost, and Game Over appears when no
lives remain. Destroyed bricks can drop multi-ball, score-booster, slow-motion,
and extra-life power-ups. Consecutive hits build a combo multiplier up to 5x.
Gameplay supports mouse and touch aiming, a dotted trajectory preview, and
wall bouncing.

## Database and API

The server reads `PORT` and `MONGODB_URI` from `server/.env`. Copy
`server/.env.example` to `.env` and set a MongoDB URI for a local MongoDB
instance or an approved hosted database. Connection errors are logged without
printing the URI; `GET /api/health` reports `database` as `connected`,
`connecting`, or `disconnected`. Persistence routes return `503` while MongoDB
is unavailable.

The frontend reads `VITE_API_BASE_URL` from `client/.env`; `/api` is the
default and is proxied to `http://localhost:3000` by Vite. Browser progress
continues to use Zustand and LocalStorage when the API cannot be reached.

Player-owned routes require a verified VELoop identity. The repository does
not include the VELoop authentication middleware, so these routes respond with
`503 AUTH_NOT_CONFIGURED` until it is provided. Do not send an unverified
player ID from the browser. The server exports `createApp(identityMiddleware)`
for the approved middleware to populate `request.playerIdentity` with a
verified `{ subject, email?, name? }`.

All player routes return JSON. Session completion writes a score and
recalculates progress from finished sessions, making a repeated completion
request safe and avoiding a MongoDB replica-set transaction requirement.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server and database status |
| `GET`, `PUT` | `/api/players/me` | Read or update the authenticated player's display name |
| `POST` | `/api/sessions` | Start a session with `{ "levelNumber": 1 }` |
| `GET` | `/api/sessions?limit=20` | List recent sessions |
| `GET` | `/api/sessions/:sessionId` | Read an owned session |
| `PATCH` | `/api/sessions/:sessionId` | Update active score, moves, lives, or combo multiplier |
| `POST` | `/api/sessions/:sessionId/complete` | Finish with final score, moves, lives, combo, and `status` (`completed` or `game_over`) |
| `POST` | `/api/scores` | Save/read a score for a finished `{ "sessionId": "..." }` |
| `GET` | `/api/scores?limit=20&levelNumber=1` | Read the player's score history |
| `GET` | `/api/scores/highest?limit=20` | Read the player's highest scores |
| `GET` | `/api/scores/level/:levelNumber` | Read scores for a level |
| `GET` | `/api/progress/me` | Read player progress |
| `POST` | `/api/progress/levels/:levelNumber/complete` | Reconcile an owned completed session into progress |

A completion request example:

```json
{
  "status": "completed",
  "score": 240,
  "movesPlayed": 7,
  "livesRemaining": 2,
  "comboCount": 4,
  "comboMultiplier": 4,
  "maxComboMultiplier": 5
}
```

Successful requests return resource objects, for example
`{ "session": { "sessionId": "...", "status": "active", "levelNumber": 1 } }`.
Invalid values return `400`; locked levels return `403`; missing resources
return `404`; duplicate or already-finished operations return `409`; missing
authentication integration or database connectivity returns `503`.

## Checks

```powershell
Set-Location .\client
npm run build
npm run lint

Set-Location ..\server
npm run build
```
