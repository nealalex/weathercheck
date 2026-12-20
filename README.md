# WeatherWatch — Canadian Weather & Camera Position Monitor

A Progressive Web App (PWA) for iPhone and Mac to monitor favorite latitude/longitude weather positions with live Canadian highway traffic cameras, animated precipitation radar, mountain & driving condition ratings, and custom watchdog threshold alerts.

## Features
- **Morning Briefing Wall Dashboard:** At-a-glance view of all saved positions with current temp, wind/gusts, visibility, freezing level, mountain/driving status, active alerts, and the nearest live camera snapshot.
- **Flexible Lat/Long Input:** Paste decimal coordinates (`51.1784, -115.5708`), DMS (`51°10'42"N 115°34'15"W`), or an Apple Maps / Google Maps pin URL.
- **Canadian Highway & Open Camera Feeds (No API Key Required):**
  - **DriveBC** (1,000+ BC highway & mountain pass cams)
  - **511 Alberta, 511 Ontario, 511 Manitoba, 511 Nova Scotia, 511 Yukon**
  - **Custom Camera URLs** (pin any `https://` snapshot URL per position)
  - Optional **Windy Webcams API v3** (`WINDY_WEBCAMS_API_KEY`) for worldwide open webcams.
- **Interactive Animated Radar & Camera Map:** Dark map centered on each position with search radius, clickable camera pins, and animated **RainViewer** precipitation radar.
- **Mountain & Driving Conditions:** Automatic evaluation of freezing level vs. spot elevation, snow risk, black-ice risk, visibility, and crosswind gusts.
- **Custom Watchdog Alerts:** Set per-spot threshold rules (temperature, wind gusts, visibility, snowfall) that highlight right on the Morning Briefing wall.
- **Backup & Share:** Export/import saved positions as JSON.

## Local Development

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

## Optional Environment Variables
Copy `.env.example` to `.env.local` if you want to enable global Windy Webcams:

```bash
cp .env.example .env.local
```

## Deploying from GitHub (Free)
1. Push this directory to a new GitHub repository.
2. Import the repo into **Vercel** (recommended for Next.js) or **Cloudflare Pages**.
3. Open the deployed HTTPS URL in Safari on your dad's **iPhone** and tap **Share → Add to Home Screen** (or **File → Add to Dock** in Safari on **Mac**).
