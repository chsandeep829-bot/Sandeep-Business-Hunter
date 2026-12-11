# Sandeep Business Hunter

AI-assisted local business discovery, public-information research, opportunity tracking and human-reviewed proposal preparation for Sandeep Developments.

## Current foundation
- React + TypeScript + Vite dashboard.
- Sample pipeline records, searchable by business name and category.
- Business detail drawer and editable lead status.
- Cloudflare Worker API with health/config and lead endpoints.
- Optional Cloudflare D1 schema for persistent leads.
- GitHub Actions build workflow.

> The dashboard currently contains clearly labelled demo records. It does not yet discover live businesses or verify website ownership. Do not treat sample records or AI-generated ideas as real leads.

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
``

## Planned integrations
1. Live business discovery using a permitted Places/business data provider.
2. Website presence checks and source-backed research.
3. AI opportunity analysis through the Sandeep AI Gateway.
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
See `.env.example`. Firebase client configuration is intended for public client-side app initialization; server-side secrets must remain in Cloudflare Worker secrets.

## Status
Early development foundation. Live discovery, authentication wiring, provider integrations, approvals and production security hardening remain to be implemented.