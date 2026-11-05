# G-One local API

This local Express API stores user accounts, donor profiles, inventory batches, and blood requests in MongoDB. Passwords are bcrypt-hashed, and authenticated sessions are stored in MongoDB and sent using HTTP-only, same-site cookies. Use fictional blood-network records only; this application is not a production medical system.

## Start

From the project root:

```powershell
npm install --prefix server
npm start --prefix server
```

The server reads `server/.env`. Copy `server/.env.example` if needed, set `MONGODB_URI`, and replace `SESSION_SECRET` with a random secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Never commit `server/.env`. The API binds to `0.0.0.0`, using `PORT` when set and otherwise port `5000`. Express trusts one reverse-proxy hop so production secure session cookies work behind Render's TLS-terminating proxy.

## Routes

- `GET /api/health`
- `GET /api/predictions/demand`
- `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/donors`, `POST /api/donors`
- `GET /api/inventory`, `POST /api/inventory`
- `GET /api/requests`, `POST /api/requests`

Public signup is restricted to Donor and Patient. Hospital, Blood Bank, and Admin accounts must be provisioned by an operator in an interactive terminal using `npm run provision-user --prefix server`; the entered password is not echoed. Server routes independently check the role on each request. Any authenticated role can read inventory; only Hospital/Blood Bank/Admin can read donor records; Blood Bank/Admin can add batches; Hospital/Blood Bank/Admin can register donors; Hospital/Patient/Blood Bank/Admin can create requests. Donor responses omit patient names and contact information; Patients can read only their own saved requests, and a Patient's submitted request name is taken from their authenticated account rather than the request body.

Create endpoints validate model constraints and reject unknown fields, including client-supplied IDs or status fields. The current API has no update/delete routes, so there are no status mutation or record-ID lookup endpoints. Invalid JSON and validation failures return client errors without echoing malformed body values; unexpected database failures return a generic server error.

Login/signup attempts are rate-limited. CORS is restricted to the Vite development origins in `FRONTEND_ORIGINS` (defaults to `http://localhost:5173,http://127.0.0.1:5173`), with credentialed requests; unsafe browser requests are also checked against their Origin header. The frontend uses `VITE_API_BASE_URL` when set; otherwise it matches the current frontend hostname (`localhost` or `127.0.0.1`) to preserve cookie scoping. Do not open the frontend and API using mismatched hostnames.

## Demand forecasting demonstration

Install Python 3 and the package in `forecasting/requirements.txt`. The authenticated `GET /api/predictions/demand` route runs `forecasting/forecast.py` and returns a one-sample-week forecast from a scikit-learn `RandomForestRegressor`. Set `PYTHON_EXECUTABLE` in `server/.env` if the interpreter with scikit-learn installed is not the default (`python` on Windows, `python3` elsewhere). The backend Docker image installs Python 3, pip, and every package in `forecasting/requirements.txt`, and configures the forecasting virtual environment as the script interpreter. Build it from the project root with `docker build -t g-one-backend ./server`. The model trains from `forecasting/data/synthetic_weekly_demand.csv`, containing 12 fictional weekly demand values per blood group. These values are synthetic examples only, not real hospital, donor, or blood-bank data; the results are not suitable for medical or emergency decisions. If the Python runtime or package is missing, the route responds with HTTP 503 and the frontend displays an unavailable state.

The old `g-one-demo-profiles` localStorage entry is removed by the frontend on startup. Existing demo-only profiles are not migrated; users must register again. No password is stored in the browser.

## Backend tests

Run the authentication and authorization tests from the project root:

```powershell
npm test --prefix server
```

The tests use Node's built-in test runner and a uniquely named, temporary database on local MongoDB. They refuse to run if `MONGODB_URI` points to a non-local host, start a separate API process with a test-only session secret, and remove only their own isolated test database after completion. They cover authentication/session invalidation, role permissions, Patient ownership and identity binding, Donor data redaction, demand forecast API output, validation, password hashing, and persistence reads. They do not use the configured `g_one` database.
