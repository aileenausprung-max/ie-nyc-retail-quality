# Regional Revenue Overview — IE NYC retail data quality app

Live app (production): https://ie-nyc-retail-quality-eight.vercel.app

A dashboard for a retailer's Head of Sales Operations who must decide **which one region
(Midwest, Northeast, South or West) gets the Q4 operations review first**. It is built on
600 synthetic orders (1 Jan – 27 Sep 2026) sold through three channels (Online, Partner, Store).

## Pages

| Page | What it does |
|---|---|
| `index.html` | Main dashboard: net revenue, orders, cancellation and refund rates, average order value and data-quality exposure by region, channel and month, plus four views (`viewa.js`–`viewd.js`) |
| `app.html` | Wrapper page that shows the dashboard (`/`) |
| `about.html` | Data quality page: live checks from the database (`/api/dq`) |
| `whatif.html` | What-if: what the Northeast review could be worth if it restores Store + Online orders |

## How it is built

- **Front end:** plain HTML, CSS (`ui.css`) and JavaScript, no build step. The dashboard data is
  in `data.js`; `detail.js`, `app.js` and the view files draw the charts and tables.
- **Server:** Vercel serverless functions in `api/` (Node.js, CommonJS):

| Endpoint | Purpose |
|---|---|
| `POST /api/ask` | "Ask your data" assistant: builds a small KPI table on the server and asks an AI model |
| `POST /api/explain` | Explains the net revenue for the selected filters in plain language |
| `GET/POST /api/suggest` | "AI proposes, you approve": AI suggests an action, a person approves or rejects it; only approved actions run |
| `POST /api/n8n` | Calls the n8n workflows (Hello World and the order-record check agent) |
| `GET /api/results` | Reads saved agent results from Supabase |
| `GET /api/dq` | Live data-quality checks from Supabase |

- **Database:** Supabase Postgres with a medallion layout — `raw` (untouched source tables),
  `silver` (cleaned views: duplicates removed, region/category spellings standardised, problems
  flagged rather than deleted) and `gold` (`fct_orders`, `kpi_region_month`).
- **Automation:** n8n Cloud workflows called through webhooks with a header secret.
- **AI:** Groq (`openai/gpt-oss-20b`) when `GROQ_API_KEY` is set; otherwise a free public model.

## Configuration

All keys stay on the server as Vercel environment variables and are **never** in this repository.
See `env.example` for the names. Values are set in Vercel → Project → Settings → Environment Variables.

## Run locally

```bash
npm i -g vercel
vercel dev        # serves the pages and the api/ functions on http://localhost:3000
```

## Testing and known issues

The app was checked for API robustness, AI quality and agent behaviour (Session 6). Findings and
fixes are tracked as GitHub issues in this repository (#1–#17). Data-quality findings
(refunds on unpaid cancelled orders, −1 quantity lines, unknown customers, discount = 1.5,
data-quality exposure above 10% in Aug–Sep) are shown in the app and flagged in the `silver` layer.
