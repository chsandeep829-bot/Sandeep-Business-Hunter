# Sandeep Business Hunter

AI-assisted local business discovery, public-information research, opportunity tracking and human-reviewed proposal preparation for Sandeep Developments.

## Current features
- React + TypeScript + Vite dashboard.
- Firebase email/password and Google sign-in.
- Firebase-token-protected Cloudflare Worker API.
- Business discovery through SerpApi Google Maps when configured, with free-keyless OpenStreetMap + Overpass fallback.
- Conversational AI Business Hunter agent through an OpenAI-compatible Sandeep AI Gateway endpoint.
- Individual business research with facts separated from hypotheses.
- Sample business pipeline, searchable filters and business detail drawer.
- Human-reviewed outreach drafts; WhatsApp opens a prefilled draft only and never sends automatically.

> Demo records are examples, not real leads. A missing website URL in a directory is not proof that a business has no website. AI analysis contains hypotheses that must be confirmed with the owner.

## Local development
```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` to your deployed Worker URL when building for production.

## Build
```bash
npm run build
```

## Firebase setup
1. Create or select a Firebase project.
2. Enable Email/Password and Google providers in Firebase Authentication.
3. Add the Firebase web app values to the `VITE_FIREBASE_*` variables.
4. Add the same Firebase Web API key to Cloudflare as `FIREBASE_WEB_API_KEY`.

## Cloudflare Worker setup
Authenticate with Wrangler:
```bash
npx wrangler login
npx wrangler dev
```

Set the following secrets on the Cloudflare Worker. A GitHub Actions secret is not automatically available to the running Worker; add `SERPAPI_API_KEY` here as well if you want SerpApi enabled. `AI_GATEWAY_URL` must be the full OpenAI-compatible chat completions endpoint URL:
```bash
npx wrangler secret put FIREBASE_WEB_API_KEY
npx wrangler secret put AI_GATEWAY_URL
npx wrangler secret put AI_GATEWAY_API_KEY
# Optional: configure SerpApi Google Maps discovery (the key belongs on the Worker)
npx wrangler secret put SERPAPI_API_KEY
# Optional if the gateway requires a specific model name:
npx wrangler secret put AI_GATEWAY_MODEL
```

Business discovery uses SerpApi Google Maps when the Worker has `SERPAPI_API_KEY`. The Worker calls `https://serpapi.com/search.json` with `engine=google_maps`; public result fields can include business name, category, address, phone, website, rating metadata and coordinates. If the key is missing or SerpApi cannot return usable results, the Worker falls back to OpenStreetMap + Overpass and Nominatim. The fallback is free-keyless but subject to public-service fair-use limits and incomplete community data. SerpApi usage is subject to its account quota, pricing and license terms; check whether your intended use is permitted before using it commercially. Do not bulk scrape.

Public phone numbers are not consent to receive WhatsApp messages. The UI only opens a prefilled WhatsApp draft after the user confirms that the contact explicitly opted in; the user must review and manually send it. No WhatsApp API sending integration is configured.

## Optional D1 persistence
Create a D1 database, set its ID in `wrangler.toml`, uncomment the D1 binding, and run:
```bash
npx wrangler d1 create sandeep-business-hunter
npx wrangler d1 execute sandeep-business-hunter --file=worker/schema.sql
```

Deploy with `npm run worker:deploy`.

## API routes
- `GET /api/health` — public service health check.
- `GET /api/config` — public integration configuration status, including the active discovery provider (SerpApi when configured, otherwise OpenStreetMap).
- `GET /api/discover?location=...&category=...` — Firebase-authenticated business search using SerpApi Google Maps when configured, with OpenStreetMap fallback.
- `POST /api/agent/chat` — Firebase-authenticated conversational AI agent.
- `POST /api/research` — Firebase-authenticated AI research for a supplied public business listing.
- `GET/POST /api/leads` — Firebase-authenticated lead API; requires D1 for persistence.

## Responsible-use rules
- Use public business information and respect each provider's terms, attribution requirements and usage limits.
- Do not collect patient data or private customer information.
- A missing website URL is not proof of a business problem.
- Clearly distinguish verified facts from AI-generated hypotheses.
- Outreach remains draft-only until a human explicitly approves it.
- Do not send unsolicited messages automatically.

## Current limitations
Persistent lead saving from the dashboard, website verification, full opportunity scoring, approval queue, and production security hardening remain to be completed.

## CI
GitHub Actions runs the TypeScript/Vite production build on pushes to `main` and pull requests.