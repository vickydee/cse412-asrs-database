# AeroSafety
Test
## Deploy to Vercel

Import this repository into Vercel with the **Vite** preset, repository root directory,
and **Node.js 22.x**. Add `GEMINI_API_KEY` to the project's environment variables,
then deploy. `vercel.json` configures dependency installation, the frontend build,
API routing, and SPA fallback.

See the [Vercel deployment guide](docs/vercel-deployment.md) for setup and smoke checks,
and [CHANGELOG.md](CHANGELOG.md) for the deployment restructuring changes.

```text
api/index.ts         Vercel function entry point
src/server/app.ts    Shared Express API routes
src/server/          Gemini agent and dataset client
src/                React frontend
scripts/server.ts   Local development and standalone production server
dist/               Generated frontend output
vercel.json         Vercel build, function, and routing configuration
Dockerfile          Optional container deployment (not used by Vercel)
```

### a NASA ASRS Aviation Incident Report Database Application Agent

**AeroSafety** is an agent for querying the NASA ASRS Database (NASA Aviation Safety Reporting System, ~47,700 incident records across `train`, `validation`, and `test` splits) using Google Gemini AI (Google AI Studio) via real-time tool calling and semantic search.

---

## Key Features

- Powered by Gemini 3.8 Flash for Google AI Studio
- The agent invokes live database tools and server-side function calling.
- **Strict Narrative vs. Synopsis Separation:** Explicitly distinguishes subjective reporter submissions (`Report 1_Narrative`, `Report 2_Narrative`) from NASA expert summaries (`Report 1.2_Synopsis`) and analytical conclusions.
- **Accurate Aviation Date Formatting:** Correctly interprets `YYYYMM` records (e.g. `201808` → **August 2018**) without fabricating days of the month.
- **NASA ASRS Database Live API:** Queries live incident records with support for full-text search, SQL `WHERE` metadata filtering (aircraft make/model, flight phase, weather conditions, airspace), sequential row sampling, and unique Accession Number (ACN) lookup.
- **Interactive Web Interface:** Modern, responsive cockpit/telemetry theme with:
  - Real-time conversational agent with tool call execution inspectors.
  - Direct Query Explorer with query builder and presets.
  - Deep Report Modal with full narratives, callbacks, environmental factors, and raw JSON export.

---

## 🏗️ Architecture

```
[ User Browser ]
       │
       ▼
[ AeroSafety Web Server ] (Express + Node.js on port 3000)
  ├── 1. Serves compiled React + Tailwind frontend (dist/ or Vite middleware)
  ├── 2. /api/chat ──► Gemini 3.8 Flash (AI Studio SDK)
  │                      │
  │                      ▼ (Tool calls: searchRecords, filterRecords, getReportByACN)
  └── 3. /api/records/* ─► NASA ASRS Database API (~47,723 records)
```

- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide icons.
- **Backend:** Node.js, Express, `@google/genai` TypeScript SDK.
- **Data Source:** NASA ASRS Incident Database API (`elihoole/asrs-aviation-reports`).

---

## 🚀 How to Run Locally (Development Web Server)

### Prerequisites

1. **Node.js 22.x, version 22.12 or newer** (also specified in `.nvmrc`):
   ```bash
   node -v
   ```
2. **Gemini API Key**: Obtain a free API key from [Google AI Studio](https://aistudio.google.com/).

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/AeroSafety.git
   cd AeroSafety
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
   Edit `.env` and set your `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY="your-gemini-api-key-here"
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
The server will bind to `0.0.0.0:3000`, serve static assets from `./dist`, and route all `/api/*` calls to the research agent and NASA ASRS database proxy.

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
Environment=GEMINI_API_KEY="your-gemini-api-key-here"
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
  -e GEMINI_API_KEY="your-gemini-api-key-here" \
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
  --set-env-vars GEMINI_API_KEY="your-gemini-api-key-here"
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
   - `GEMINI_API_KEY`: `<your-gemini-api-key>`
   - `NODE_ENV`: `production`

#### For Railway:
1. Select **New Project** → **Deploy from GitHub repo**.
2. Railway detects the `Dockerfile` or `package.json` automatically.
3. Under **Variables**, add `GEMINI_API_KEY`.
4. Expose port `3000`.

---

### 4. Deploy to a Virtual Machine (VPS / AWS EC2 / DigitalOcean) with Nginx & SSL

1. Clone repo to server:
   ```bash
   git clone https://github.com/<your-username>/AeroSafety.git /var/www/aerosafety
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
| `GEMINI_API_KEY` | **Yes** | — | Google Gemini API key for the research agent. |
| `PORT` | No | `3000` | Port on which the Express web server listens. |
| `NODE_ENV` | No | `development` | Set to `production` when running compiled frontend build. |
| `HF_DATASET` | No | `elihoole/asrs-aviation-reports` | NASA ASRS database identifier. |
| `HF_CONFIG` | No | `default` | Configuration split name. |
| `HF_SPLIT` | No | `all` | Default scope (`all`, `train`, `validation`, or `test`). |
| `HF_TOKEN` | No | — | Optional server-side bearer token if accessing private copies. |

---

## 📡 REST API Reference

AeroSafety includes built-in REST endpoints:

- `POST /api/chat`
  - **Body:** `{ "message": "Show report 1574675", "scope": "all", "history": [...] }`
  - **Response:** Agent answer, tool executions list, cited report records, and timing.

- `GET /api/dataset/info`
  - **Response:** Database splits (`train`, `validation`, `test`), row counts, and health status.

- `GET /api/records/acn/:acn?scope=all`
  - **Response:** Complete report by numeric Accession Number.

- `GET /api/records/search?query=runway+incursion&limit=10&offset=0&scope=all`
  - **Response:** Full-text search across narratives and synopses with per-split pagination.

- `GET /api/records/filter?where="Aircraft 1.2_Make Model Name"='B737-700'&limit=10&offset=0`
  - **Response:** SQL `WHERE` predicate query against verified database schema.

- `GET /api/records/rows?limit=10&offset=0&scope=train`
  - **Response:** Sequential row browsing from a specified split.

---

## 🛡️ Aviation Safety Disclaimer

ASRS reports are voluntary, confidential submissions provided to NASA's Aviation Safety Reporting System. They represent the personal perspectives of flight crew, controllers, and maintenance personnel. They do **not** constitute official accident investigation findings (which are conducted by the NTSB) and do not represent a statistical census of all aviation incidents.

---

## 📄 License

Apache License 2.0. See LICENSE for details.
