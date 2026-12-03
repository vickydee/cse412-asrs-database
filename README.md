# AeroSafety
## Deploy to Vercel

Import this repository into Vercel with the **Vite** preset, repository root directory,
and **Node.js 22.x**. Set the four server variables in [the deployment guide](docs/vercel-deployment.md),
then deploy. `vercel.json` configures dependency installation, the frontend build,
API routing, and SPA fallback.

See the [Vercel deployment guide](docs/vercel-deployment.md) for setup and smoke checks,
and [CHANGELOG.md](CHANGELOG.md) for the deployment restructuring changes.

```text
api/index.ts         Vercel function entry point
src/server/app.ts    Shared Express API routes
src/server/          ASU RC agent and Neon dataset client
src/                React frontend
scripts/server.ts   Local development and standalone production server
dist/               Generated frontend output
vercel.json         Vercel build, function, and routing configuration
Dockerfile          Optional container deployment (not used by Vercel)
```

### a NASA ASRS Aviation Incident Report Database Application Agent

**AeroSafety** is an agent for querying the NASA ASRS Database (NASA Aviation Safety Reporting System, ~47,700 incident reports) using ASU Research Computing (RC) with live tool calls and PostgreSQL full-text search. The app searches the full collection and cites reports by ASRS accession number (ACN).

---

## Key Features

- Powered by an ASU RC model with function calling
- The agent invokes live database tools and server-side function calling.
- **Strict Narrative vs. Synopsis Separation:** Explicitly distinguishes subjective reporter submissions (`Report 1_Narrative`, `Report 2_Narrative`) from NASA expert summaries (`Report 1.2_Synopsis`) and analytical conclusions.
- **Accurate Aviation Date Formatting:** Correctly interprets `YYYYMM` records (e.g. `201808` → **August 2018**) without fabricating days of the month.
- **NASA ASRS Database Live API:** Queries live incident records with support for full-text search, named metadata filters (aircraft model, flight phase, flight conditions, state, month, primary problem), sequential row sampling, and unique Accession Number (ACN) lookup.
- **Interactive Web Interface:** Modern, responsive cockpit/telemetry theme with:
  - Real-time conversational agent with tool call execution inspectors.
  - Direct Query Explorer with Filter Reports, ACN Lookup, and Add Report tabs.
  - Full report modal with narratives, callbacks, environmental factors, raw JSON, editing, and confirmed deletion.

---

## 🏗️ Architecture

```
[ User Browser ]
       │
       ▼
[ AeroSafety Web Server ] (Express + Node.js on port 3000)
  ├── 1. Serves compiled React + Tailwind frontend (dist/ or Vite middleware)
  ├── 2. /api/chat ──► ASU RC (OpenAI-compatible API)
  │                      │
  │                      ▼ (Tool calls: searchRecords, filterRecords, getReportByACN)
  └── 3. /api/records/* ─► Neon Postgres (~47,723 records)
```

- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide icons.
- **Backend:** Node.js, Express, OpenAI TypeScript SDK and Neon serverless driver.
- **Data Source:** All live report queries read Neon PostgreSQL through parameterized SQL. The records were originally imported from `elihoole/asrs-aviation-reports`; the app does not query Hugging Face at runtime.

---

## 🚀 How to Run Locally (Development Web Server)

### Prerequisites

1. **Node.js 22.x, version 22.12 or newer** (also specified in `.nvmrc`):
   ```bash
   node -v
   ```
2. **Server credentials:** a Neon connection string with the [report read/write permissions](docs/vercel-deployment.md#neon-and-asu-rc-settings) and an [ASU RC API key and model ID](https://docs.rc.asu.edu/ai/api/).

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/vickydee/cse412-asrs-database.git
   cd cse412-asrs-database
   ```

2. **Install dependencies:**
   ```bash
   npm ci
   ```

3. **Configure Environment Variables:**
   Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with the settings below:
   ```env
   DATABASE_URL="your-neon-connection-string"
   OPENAI_API_KEY="your-asu-rc-key"
   OPENAI_BASE_URL="https://openai.rc.asu.edu/v1"
   RC_LLM_MODEL="your-voyager-model-id"
   PORT=3000
   NODE_ENV=development
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser. The development server mounts Vite middleware inside Express for instant Hot Module Replacement (HMR).

---

## 🖥️ How to Run as a Standalone Web Server (Production)

To run AeroSafety as a self-contained, standalone web server on any machine or VM:

### 1. Build the Frontend
Compile the React single-page application into optimized static assets:
```bash
npm run build
```
This generates the production bundle in the `./dist` folder.

### 2. Start the Express Server
```bash
npm start
```
The server will bind to `0.0.0.0:3000`, serve static assets from `./dist`, and route all `/api/*` calls to the research agent and Neon report queries.

### 3. Production Process Managers

#### Option A: Using PM2 (Recommended for 24/7 background uptime)
```bash
# Install PM2 globally
npm install -g pm2

# Build frontend
npm run build

# Start process
pm2 start "npm start" --name aerosafety

# Ensure process starts on system boot
pm2 startup
pm2 save
```

#### Option B: Using systemd (Linux VM / Ubuntu / Debian)
Create `/etc/systemd/system/aerosafety.service`:
```ini
[Unit]
Description=AeroSafety Web Server
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/var/www/aerosafety
Environment=NODE_ENV=production
Environment=PORT=3000
EnvironmentFile=/var/www/aerosafety/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```
Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable aerosafety
sudo systemctl start aerosafety
```

---

## 🚢 How to Deploy from GitHub

### 1. Deploy with Docker (Any Container Host)

A production-ready `Dockerfile` is included in the root directory.

```bash
# Build the Docker container image
docker build -t aerosafety:latest .

# Run the container
docker run -d \
  --name aerosafety \
  -p 3000:3000 \
  --env-file .env \
  -e PORT=3000 \
  aerosafety:latest
```
Visit `http://localhost:3000`.

---

### 2. Deploy to Google Cloud Run (Serverless)

Google Cloud Run provides scale-to-zero serverless hosting with HTTPS out of the box:

```bash
# Authenticate with Google Cloud
gcloud auth login
gcloud config set project <YOUR_GCP_PROJECT_ID>

# Deploy directly from source directory
gcloud run deploy aerosafety \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000 \
  --env-vars-file /path/to/server-settings.yaml
```

Cloud Run will automatically build the container image and provide a live secure URL (e.g. `https://aerosafety-xyz.a.run.app`).

---

### 3. Deploy to Render / Railway / Fly.io

You can connect your GitHub repository directly to modern PaaS providers:

#### For Render:
1. Create a **New Web Service** connected to your GitHub repository.
2. Configure settings:
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. In **Environment Variables**, add:
   - Set the Neon and ASU RC variables listed below.
   - `NODE_ENV`: `production`

#### For Railway:
1. Select **New Project** → **Deploy from GitHub repo**.
2. Railway detects the `Dockerfile` or `package.json` automatically.
3. Under **Variables**, add the Neon and ASU RC settings listed below.
4. Expose port `3000`.

---

### 4. Deploy to a Virtual Machine (VPS / AWS EC2 / DigitalOcean) with Nginx & SSL

1. Clone repo to server:
   ```bash
   git clone https://github.com/vickydee/cse412-asrs-database.git /var/www/aerosafety
   cd /var/www/aerosafety
   npm install
   npm run build
   ```
2. Start the web server on port `3000` via PM2 or systemd.
3. Configure Nginx reverse proxy in `/etc/nginx/sites-available/aerosafety`:
   ```nginx
   server {
       server_name aerosafety.yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
4. Enable site and install SSL certificate with Certbot:
   ```bash
   sudo ln -s /etc/nginx/sites-available/aerosafety /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d aerosafety.yourdomain.com
   ```

---

## ⚙️ Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `DATABASE_URL` | **Yes** | — | Server-only Neon connection string. |
| `OPENAI_BASE_URL` | No | ASU RC gateway | Defaults to `https://openai.rc.asu.edu/v1`. |
| `RC_LLM_MODEL` | **Yes** | — | Voyager chat model ID with function calling. |
| `OPENAI_API_KEY` | **Yes** | — | ASU RC API key for the research agent. |
| `PORT` | No | `3000` | Port on which the Express web server listens. |
| `NODE_ENV` | No | `development` | Set to `production` when running compiled frontend build. |

For obsolete Gemini and Hugging Face settings, see
[Remove obsolete configuration after migration](docs/vercel-deployment.md#remove-obsolete-configuration-after-migration).

---

## 📡 REST API Reference

AeroSafety includes built-in REST endpoints:

- `POST /api/chat`
  - **Body:** `{ "message": "Show report 1574675", "history": [...] }`
  - **Response:** Agent answer, tool executions list, cited report records, and timing.

- `GET /api/dataset/info`
  - **Response:** Database metadata, report counts, and health status.

- `GET /api/records/acn/:acn`
  - **Response:** Complete report by numeric Accession Number, including a `revision`
    used to prevent overwriting a newer version.

- `GET /api/records/date-bounds`
  - **Response:** `{ "minMonth": "YYYYMM", "maxMonth": "YYYYMM" }`, calculated
    from valid `asrs_erd.report.event_yyyymm` values. Both are `null` when there are
    no dated reports. Blank values, invalid months, year zero, and malformed dates
    do not set the range. The response is not cached.

Filter, Add Report, and Edit Report date pickers show and enforce this inclusive
range. The API also checks date filters, aggregate queries, and submitted report
months against the current limits. Typed dates outside the range are rejected with
the allowed months, rather than silently changed. The chatbot can retrieve coverage
with `getReportDateBounds`. Forms refresh limits after local writes and provide a
Refresh date limits control for changes made elsewhere.

When no dated reports exist, date filtering is unavailable and the first dated
insert establishes coverage. Once dates exist, extending coverage requires importing
or correcting the data directly in the database and synchronizing its physical copy.
While date limits are loading or unavailable, date inputs are disabled; other filters
remain usable, and the form provides a retry control. Report-number bounds are unchanged.

- `POST /api/records`
  - **Body:** `{ "fields": { "acn_num_ACN": "987654321", "Time_Date": "202611", "Report 1.2_Synopsis": "Example" } }`
  - **Response:** HTTP 201 with `{ "record": ... }`. Duplicate report numbers return 409.

- `PATCH /api/records/acn/:acn`
  - **Body:** `{ "fields": { "acn_num_ACN": "987654321", "Report 1.2_Synopsis": "Corrected" }, "revision": "<revision from GET>" }`
  - Omitted fields are preserved. Empty strings clear editable fields. The ACN cannot change.
  - **Response:** `{ "record": ... }` with a new revision; stale revisions return 409.

- `DELETE /api/records/acn/:acn`
  - **Body:** `{ "revision": "<revision from GET>" }`
  - **Response:** `{ "deleted": true, "acn": "987654321" }`. Missing reports return 404.

The editor accepts the fields listed in `src/reportEditor.ts`, with sections for report,
event, place, environment, two aircraft, and two narrative/callback accounts. Unknown
original payload fields, people, components, and child events are preserved on update.
Reports with multiple root events are rejected by the single-event editor to avoid
assigning details to the wrong event.

Writes update `asrs.source_report` and its `asrs_erd` copy in one transaction. The
existing `asrs` views then reflect the source change automatically. New records use
internal provenance `manual` with no imported row index and appear in full-collection
queries and chat results. Deletes cascade to dependent rows; shared contributing-factor
names remain. External imports still need to synchronize `asrs_erd` themselves.

Editing is public by design. SQL runs on the server with parameterized values, and the
chat agent has only read tools. No new environment variable or migration is needed;
the `DATABASE_URL` role must have the [documented write privileges](docs/vercel-deployment.md#neon-and-asu-rc-settings).

- `GET /api/records/search?query=runway+incursion&limit=10&offset=0`
  - **Response:** Full-text search across report text with pagination over the full collection.

- `GET /api/records/filter?aircraftModel=B737-700&limit=10&offset=0`
  - **Response:** Reports matching all supplied named filters. The legacy `where` parameter accepts quoted equality clauses joined by `AND`.
  - The **Filter Reports** tab provides labeled controls grouped by Reports, Events,
    Places, Environment, Aircraft, and Narratives. Blank fields are ignored; all
    filled fields must match. Suggestions come from `/api/records/filter-options`.

| Section | Parameters | Match behavior |
| --- | --- | --- |
| Reports | `acnFrom`, `acnTo` | Inclusive numeric report-number bounds; either end can be omitted. |
| Reports | `monthFrom`, `monthTo` | Inclusive event-month bounds, encoded as `YYYYMM`. |
| Reports | `month`, `primaryProblem` | Exact month or case-insensitive primary problem. |
| Events | `anomaly`, `eventResult` | Case-insensitive text contains. |
| Places | `state`, `location` | Exact two-letter state; location text contains. |
| Environment | `flightConditions`, `weather`, `light` | Exact flight conditions; weather and lighting text contains. |
| Aircraft | `aircraftModel`, `flightPhase` | Exact values on the same aircraft record. |
| Narratives | `narrative`, `callback` | Text contains on the same reporter account. |

For example, `/api/records/filter?acnFrom=1570000&acnTo=1580000&state=AZ&flightConditions=IMC`
combines a report-number range, state, and flight conditions. Related aircraft,
state, and flight-condition predicates must belong to the same event. `EXISTS`
queries prevent multiple matching aircraft from duplicating a report.

The added text filters read the corresponding imported fields in
`asrs.source_report.payload`, which is also used for report details. Existing
report, place, environment, and aircraft filters use `asrs_erd`. Both are queried
in Neon; no remote dataset API is involved. Text input is parameterized, and
`%` and `_` in a contains filter are treated as literal characters.

- `GET /api/records/rows?limit=10&offset=0`
  - **Response:** Sequential browsing across the full collection.

---

## 🛡️ Aviation Safety Disclaimer

ASRS reports are voluntary, confidential submissions provided to NASA's Aviation Safety Reporting System. They represent the personal perspectives of flight crew, controllers, and maintenance personnel. They do **not** constitute official accident investigation findings (which are conducted by the NTSB) and do not represent a statistical census of all aviation incidents.

---

## 📄 License

Apache License 2.0. See LICENSE for details.
