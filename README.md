# 🌐 WHOIS Lookup Tool

A lightweight, minimalist full-stack application for performing IP and Domain WHOIS lookups, built with **Vite + React** for the frontend SPA and a **pure Cloudflare Worker** (`src/worker.ts`) for the API.

---

## 🚀 Key Features

* **Minimalist Architecture (Zero SSR / No OpenNext):** Static React SPA bundled with Vite (`dist/`) and served by Cloudflare Workers Static Assets (`[assets]`), paired with a tiny native Cloudflare Worker (`src/worker.ts`) handling `/api/*` routes.
* **Mobile & PWA Optimized:** Top-level segmented navigation switching instantly between "Your Connection" and "Manual Lookup", with gesture and double-tap zoom prevention for a native app feel.
* **Client IP Detection & Fast Copy:** Automatically identifies the user's IP address (`/api/ip`), prioritizing Cloudflare's `cf-connecting-ip` header in production, with one-click clipboard copying.
* **WHOIS Lookups over TCP (Port 43):** Live WHOIS resolution for both IP addresses (`/api/whois/:ip`) and domain names (`/api/domain-whois`) via `whoiser`, powered by Cloudflare Workers `nodejs_compat`.
* **Edge Caching:** Caches WHOIS lookup responses via `Cache-Control` headers to optimize response times and reduce queries to upstream registries.
* **Dashboard Variable Preservation:** Preconfigured with `keep_vars = true` in `wrangler.toml` to protect Cloudflare Dashboard environment variables and secrets from being overwritten.

---

## 📁 Project Structure

```
├── index.html                    # Vite HTML entry point (PWA & viewport metadata)
├── public/                       # Static assets (favicons, icons, manifest, sw.js)
├── src/
│   ├── components/
│   │   ├── Footer.tsx            # Footer with external links & dark mode toggle
│   │   └── PwaZoomPrevention.tsx # Mobile/PWA pinch & double-tap zoom prevention
│   ├── hooks/
│   │   └── useIsStandalone.ts    # PWA standalone display-mode detection
│   ├── lib/
│   │   └── api.ts                # Frontend API client
│   ├── App.tsx                   # Main SPA component (tabbed UI & WHOIS display)
│   ├── index.css                 # Tailwind CSS v4 styles (safe areas, touch-action)
│   ├── links.ts                  # External network sites and footer links
│   ├── main.tsx                  # React root entry point
│   └── worker.ts                 # Pure Cloudflare Worker handling /api/* & ASSETS
├── vite.config.ts                # Vite + React + Tailwind v4 configuration
├── package.json                  # Dependencies and scripts
└── wrangler.toml                 # Cloudflare Workers configuration (keep_vars = true)
```

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | Vite 8 + React 19 | Fast client-side SPA served directly from Cloudflare edge assets. |
| **Styling** | Tailwind CSS 4 | Utility-first responsive CSS styling with class-based dark mode. |
| **Backend API** | Cloudflare Worker (`src/worker.ts`) | Native Web Fetch handler with `nodejs_compat` for TCP sockets. |
| **WHOIS Resolution** | `whoiser` | Query engine executing TCP connections to port 43 across global registries. |

---

## ⚙️ Development and Deployment

### 1. Prerequisites

* Node.js (v24+, LTS recommended)
* npm

---

### 2. Local Development

Run the Vite dev server alongside the local Cloudflare Worker (`wrangler dev`) so `/api/*` requests are proxied seamlessly:

```bash
# Install dependencies
npm install

# Terminal 1: Start local Cloudflare Worker API on port 8787
npm run dev:worker

# Terminal 2: Start Vite dev server (proxies /api -> 127.0.0.1:8787)
npm run dev
```

Or build once and preview the full production bundle inside `workerd`:

```bash
npm run preview
```

---

### 3. Cloudflare Deployment

Deploy the static SPA (`dist/`) and pure Worker (`src/worker.ts`) to Cloudflare Workers:

1. **Build the frontend SPA:**
   ```bash
   npm run build
   ```

2. **Deploy to Cloudflare:**
   ```bash
   # Log in to Cloudflare (first time only)
   npx wrangler login

   # Deploy
   npm run deploy
   ```

> **Important — `keep_vars = true`:**  
> `wrangler.toml` is configured with `keep_vars = true`. This prevents Wrangler deployments from wiping out environment variables or secrets configured in the Cloudflare Dashboard.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.
