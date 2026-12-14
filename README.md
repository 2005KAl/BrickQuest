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
Each level starts with three lives. Losing the ball without hitting a brick
costs one life. The game interface also counts each ball launch as a move;
after all lives are lost, the player can restart the level or return to the
level map. Gameplay supports mouse and touch aiming, a dotted trajectory
preview, and wall bouncing.

## Checks

```powershell
Set-Location .\client
npm run build
npm run lint

Set-Location ..\server
npm run build
```
