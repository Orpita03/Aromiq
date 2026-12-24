# AROMIQ

## Run locally

Backend (port 5001):
```bash
cd backend
npm install
npm run dev
```

Frontend (port 5173):
```bash
cd AROMIQ_FRONTEND
npm install
npm run dev
```

Open http://localhost:5173

## Notes

- If switching between macOS and Windows, delete `node_modules` first and run `npm install` again.
- Admin login: `admin@aromiq.com` / `AromiqAdmin@2026`
- Data is in-memory (`backend/data/store.js`), resets on server restart.
