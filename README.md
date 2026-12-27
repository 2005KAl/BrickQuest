# Brick Breaker Quest

Brick Breaker Quest is a full-stack arcade game project. The frontend includes
a responsive level map, locally persisted level progression, and Phaser Arcade
Physics gameplay. A level is completed when all its bricks are cleared.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Game engine:** Phaser 3.90.0
- **State and animation:** Zustand, Framer Motion
- **Backend:** Node.js, Express, TypeScript
- **Database:** SQLite with `better-sqlite3` and versioned schema migrations
- **Authentication:** Username/email/password accounts, bcrypt password hashes, JWTs in HttpOnly cookies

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
    services/api/     # Auth, progress, score, and leaderboard API client
    store/            # Zustand application state
server/
  src/
    config/           # Environment, SQLite connection, and schema migrations
    controllers/
    routes/
    models/
    services/
```

## Run locally

Use Node.js 22 or later, supported by the installed Vite version and SQLite
driver. Install and run the backend in one terminal:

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
provides `GET /api/health`.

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

The server reads `PORT`, `DATA_DIR`, `JWT_SECRET`, and the other settings from
`server/.env`. Copy `server/.env.example` to `.env` and set a private JWT
secret of at least 32 bytes. Never commit `server/.env`; it is ignored by Git.
`DATA_DIR=./data` is the local development default and stores the SQLite
database at `server/data/brickquest.sqlite`. The server creates this directory
and applies pending schema migrations on startup. The database uses SQLite
transactions, foreign keys, and indexes for players, game sessions, scores,
progress, and leaderboard queries.

For durable production storage, set `DATA_DIR` to an **absolute path on a
persistent mounted disk** (for example, `/var/data/brickquest` after mounting a
persistent disk at `/var/data`). The server rejects a missing or relative
production `DATA_DIR`, paths inside the application working directory, and
temporary paths other than the explicit Render Free test path `/tmp/brickquest`.
Render Free has no persistent disk: data written to `/tmp/brickquest` is
ephemeral and can be lost on restart, spin-down, or redeploy. Use that path only
for disposable testing, not for player accounts, scores, or progress you need
to retain.

For durable SQLite storage, configure the hosting platform's disk mount and
environment variable together. The mounted filesystem must support SQLite file
locking; run one server instance per SQLite database file. On a platform that
offers persistent service disks, create a volume, mount it at a stable path
such as `/var/data`, and set `DATA_DIR=/var/data/brickquest`; ensure the service
user can read and write there. The repository does not select a hosting
provider, so its dashboard steps are provider-specific.

Existing MongoDB data is not automatically copied into SQLite. Back up or
export existing records before switching, and import them separately if they
need to be retained. The SQLite schema migration initializes players, game
sessions, scores, and player progress; it does not delete or modify MongoDB
data. `GET /api/health` reports `database` as `connected`, `connecting`, or
`disconnected`; `connected` is reported only after schema initialization and a
SQLite query succeeds. Persistence routes return `503` while SQLite is
unavailable.

The frontend reads `VITE_API_BASE_URL` from `client/.env`; `/api` is the
default and is proxied to `http://localhost:3000` by Vite. Browser progress
continues to use Zustand and LocalStorage when the API cannot be reached.

Custom authentication requires `JWT_SECRET` (at least 32 bytes). Tokens expire
after `JWT_EXPIRES_IN_SECONDS` (default 30 days); the persistent cookie uses the
same lifetime. `CLIENT_ORIGIN` is the single allowed browser origin;
credentialed CORS and an exact Origin check protect cookie-authenticated
state-changing requests. Auth cookies are HttpOnly, SameSite Lax, scoped to
`/api`, and Secure in production. Registration and login are each rate-limited
to 10 attempts per IP per 15 minutes. Passwords must be at least 12 characters,
use at least three character classes, and fit bcrypt's 72-byte input limit.

The JWT subject is the player's stable SQLite ID. The existing
`request.playerIdentity` remains `{ subject, email?, name? }`; middleware
verifies signature, issuer, audience and expiry, retrieves the Player, and
populates that contract. Client-supplied identity headers are never trusted.
This project uses its own account authentication and does not depend on a
VELoop SDK.

The React client provides `/register` and `/login`; `/`, `/levels`, `/game`,
and `/profile` require a restored authenticated session. On application load,
the client waits for `/api/auth/me` before rendering a protected screen.
If session verification fails because of a network or server error, the client
shows a retry screen and does not clear a potentially valid session. A
definitive unauthenticated response clears the profile and routes to login.
Registration creates the account, then signs in through the existing login
endpoint so the HttpOnly cookie establishes the session. The Zustand auth
store holds only the safe player profile and auth status; it never stores the
JWT. Existing game progress continues to use its separate local persistence
and cloud sync. Static hosts must rewrite these client routes to `index.html`.

All player routes return JSON. Session completion writes a score and
recalculates progress from finished sessions in one SQLite transaction,
making a repeated identical completion request safe.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server and database status |
| `POST` | `/api/auth/register` | Register a username/email/password account |
| `POST` | `/api/auth/login` | Verify credentials and set the HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Clear the authentication cookie |
| `GET` | `/api/auth/me` | Read the authenticated player's safe profile |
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
| `GET` | `/api/scores/leaderboard?limit=20&levelNumber=1` | Read the global leaderboard, optionally filtered by level |
| `GET` | `/api/progress/me` | Read player progress |
| `POST` | `/api/progress/levels/:levelNumber/complete` | Reconcile an owned completed session into progress |

Import [the Postman collection](./postman/BrickBreakerQuest.postman_collection.json)
to run auth, endpoint, validation, authorization, and error-response cases.
Run the collection in order; it creates a unique throwaway account, uses the
returned cookie for the protected workflow, then logs out. The database outage
case is skipped unless `simulateDatabaseOutage` is set to `true` and the
database is actually unavailable. Do not use production accounts for
collection tests.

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
Invalid values return `400`; missing/invalid authentication returns `401`;
untrusted origins and locked levels return `403`; missing resources return
`404`; duplicate operations return `409`; rate-limited auth attempts return
`429`; database connectivity errors return `503`.

## Checks and integration status

```powershell
Set-Location .\client
npm run build
npm run lint

Set-Location ..\server
npm run build
```

Backend persistence tests and builds:

```powershell
Set-Location .\server
npm test
npm run build

Set-Location ..\client
npm run build
```

The backend tests use an isolated temporary database and remove it after the
test run. This is test-only; deployments must use the mounted persistent
`DATA_DIR` described above.
