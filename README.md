# G-One

G-One is a local React/Vite workspace with an Express API and MongoDB persistence. Use fictional information only; this is not a production medical system.

## Run locally

Prerequisites: Node.js, npm, Python 3, and a running MongoDB server.

1. Install the frontend and API dependencies from the project root:

   ```powershell
   npm install
   npm install --prefix server
   ```

2. Create `server/.env` from `server/.env.example`. Set `MONGODB_URI` and replace `SESSION_SECRET` with a random secret of at least 32 characters. `server/.env` is ignored by Git.

3. Install the forecasting package:

   ```powershell
   python -m pip install -r server/forecasting/requirements.txt
   ```

   The API runs `python` on Windows and `python3` on other platforms by default. Set `PYTHON_EXECUTABLE` in `server/.env` if Python or the installed scikit-learn package is available under a different executable.

4. Start the API in one terminal:

   ```powershell
   npm --prefix server start
   ```

   Wait for the “MongoDB connected” message before using the frontend. The API listens on `127.0.0.1:5000`.

5. Start Vite in a second terminal:

   ```powershell
   npm run dev
   ```

   Open the exact URL Vite prints. It uses port `5173`; if that port is occupied, Vite now exits instead of silently selecting a port that the API's default CORS policy rejects. Close the conflicting process or configure the matching origin in `server/.env` as `FRONTEND_ORIGINS`. Keep the frontend and API hostnames consistent (`localhost` with `localhost`, or `127.0.0.1` with `127.0.0.1`) so session cookies are sent correctly.

If the frontend reports that it cannot reach the API, check that the API process is running, MongoDB connected successfully, and the frontend origin is included in `FRONTEND_ORIGINS`.

## Demand forecast demonstration

The authenticated `GET /api/predictions/demand` endpoint runs a scikit-learn `RandomForestRegressor` against [the bundled sample data](./server/forecasting/data/synthetic_weekly_demand.csv). The CSV contains 12 fictional weekly unit-demand observations for each of eight blood groups. It is synthetic example data, not data from donors, hospitals, blood banks, or any real service. The dashboard labels its output as a trained demonstration model; it must not be used for medical, emergency, purchasing, or donor-outreach decisions. If Python or scikit-learn is unavailable, the API returns a service-unavailable response and the dashboard shows that forecast is unavailable rather than substituting a hard-coded result.

## Role access

- Donors can review workspace information but cannot create donor or blood-request records.
- Patients can create blood requests and only read their own saved requests.
- Hospitals can register donors and create blood requests.
- Blood Banks can register donors, manage inventory, and create requests.
- Admins can manage donors, inventory, and requests.

The API enforces these permissions independently of frontend navigation and form visibility. Hospital, Blood Bank, and Admin accounts must be provisioned by an operator; see [server/README.md](./server/README.md).

## Checks

```powershell
npm run lint
npm run build
node --check server/index.js
```

See [server/README.md](./server/README.md) for API routes, configuration, and backend details.
