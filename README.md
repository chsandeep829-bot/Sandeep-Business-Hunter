# Sandeep Business Hunter

AI-assisted local business discovery, public-information research, opportunity tracking and human-reviewed proposal preparation for Sandeep Developments.

## Current foundation
- React + TypeScript + Vite dashboard with Firebase email/password and Google sign-in.
- Searchable business pipeline and a Google Places discovery panel (requires a provider key).
- Business detail drawer and editable lead status.
- Firebase-token-protected Cloudflare Worker API with Google Places discovery, AI research and lead endpoints.
- Optional Cloudflare D1 schema for persistent leads.
- GitHub Actions build workflow.

> The dashboard currently contains clearly labelled demo records. Live discovery works after configuring the Google Places API key. A listing without a website URL is not proof that the business has no website. Do not treat sample records or AI-generated ideas as real leads.

## Local development
```bash
npm install
cp .env.example .env
npm run dev
```

## Build
```bash
npm run build
```

## Cloudflare Worker
Install Wrangler and authenticate with Cloudflare:
```bash
npx wrangler login
npx wrangler dev
```
Create a D1 database, update `database_id` in `wrangler.toml`, uncomment the D1 binding, and apply the schema:
```bash
npx wrangler d1 create sandeep-business-hunter
npx wrangler d1 execute sandeep-business-hunter --file=worker/schema.sql
``
Deploy with `npm run worker:deploy`.

Set provider credentials as Worker secrets, never as `VITE_*` frontend variables:
```bash
npx wrangler secret put AI_GATEWAY_URL
npx wrangler secret put AI_GATEWAY_API_KEY
# Optional, if your gateway expects a specific model name:
npx wrangler secret put AI_GATEWAY_MODEL
npx wrangler secret put GOOGLE_MAPS_API_KEY\nnpx wrangler secret put FIREBASE_WEB_API_KEY
``

## Planned integrations
1. Expanded discovery filters and persistent lead saving (Google Places Text Search is integrated; requires Places API access and a key).
2. AI-assisted business research through the OpenAI-compatible Sandeep AI Gateway endpoint. The result separates listing facts from hypotheses and questions for the owner.
4. Lead qualification, evidence tracking and proposal drafting.
5. Human approval queue before any external message or call.

## Responsible-use rules
- Use public business information and respect provider terms, quotas and rate limits.
- Do not collect patient data or private customer information.
- A missing website is not proof of a business problem.
- Clearly distinguish verified facts from AI-generated hypotheses.
- Outreach remains draft-only until a human explicitly approves it.
- Do not send unsolicited messages automatically.

## Environment
See `.env.example`. Add Firebase web config to the frontend environment. Enable Email/Password and Google sign-in in Firebase Authentication. Set `FIREBASE_WEB_API_KEY` and `GOOGLE_MAPS_API_KEY` as Cloudflare Worker secrets. The API validates Firebase ID tokens before discovery and lead operations.

## Status
Early development foundation. Firebase sign-in and authenticated Google Places discovery are implemented. Persistent lead saving, approvals, website verification and production security hardening remain to be implemented.