interface Env {
  DB?: D1Database;
  APP_ENV?: string;
  AI_GATEWAY_URL?: string;
  AI_GATEWAY_API_KEY?: string;
  AI_GATEWAY_MODEL?: string;
  GOOGLE_MAPS_API_KEY?: string;
  FIREBASE_WEB_API_KEY?: string;
}

const headers = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

async function isFirebaseUser(request: Request, env: Env): Promise<boolean> {
  if (!env.FIREBASE_WEB_API_KEY) return false;
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return false;
  try {
    const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(env.FIREBASE_WEB_API_KEY), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token })
    });
    if (!response.ok) return false;
    const data = await response.json() as { users?: unknown[] };
    return Array.isArray(data.users) && data.users.length > 0;
  } catch { return false; }
}

async function researchBusiness(request: Request, env: Env): Promise<Response> {
  if (!env.AI_GATEWAY_URL || !env.AI_GATEWAY_API_KEY) {
    return json({ error: "AI research is not configured. Add AI_GATEWAY_URL and AI_GATEWAY_API_KEY as Worker secrets." }, 503);
  }
  let body: { business?: Record<string, unknown> };
  try { body = await request.json() as { business?: Record<string, unknown> }; }
  catch { return json({ error: "Invalid JSON request." }, 400); }
  const business = body.business ?? {};
  const name = typeof business.name === "string" ? business.name.trim().slice(0,120) : "";
  const category = typeof business.category === "string" ? business.category.trim().slice(0,80) : "";
  const area = typeof business.area === "string" ? business.area.trim().slice(0,180) : "";
  const website = typeof business.website === "string" ? business.website.trim().slice(0,240) : "";
  if (!name || !category || !area) return json({ error: "Business name, category and area are required." }, 400);

  const prompt = [
    "Research this public business listing to help a small software studio prepare a useful, respectful first conversation.",
    "Use only the facts supplied below. Do not invent facts, reviews, technical problems, revenue, staff details or customer information.",
    "Separate observed facts from hypotheses. A missing website URL in a directory is not proof that the business has no website.",
    "Do not request or infer patient data, private customer data, or other sensitive personal information.",
    "Return concise sections: Public facts supplied; Possible digital improvements (clearly labelled hypotheses); Questions to ask the owner; Suitable software ideas; Evidence still needed.",
    "Do not write or send an unsolicited message. Do not claim the business needs a product unless the owner confirms it.",
    JSON.stringify({ name, category, area, website: website || "Not listed in the supplied record" })
  ].join("\n\n");

  const response = await fetch(env.AI_GATEWAY_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "authorization": "Bearer " + env.AI_GATEWAY_API_KEY },
    body: JSON.stringify({
      model: env.AI_GATEWAY_MODEL || "auto",
      messages: [
        { role: "system", content: "You are a cautious business research assistant. Clearly label hypotheses and never fabricate evidence." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2,
      max_tokens: 850
    })
  });
  if (!response.ok) return json({ error: "The AI gateway returned an error. Check the configured endpoint, model and API key." }, 502);
  const result = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const analysis = result.choices?.[0]?.message?.content;
  if (typeof analysis !== "string" || !analysis.trim()) return json({ error: "The AI gateway returned an empty research result." }, 502);
  return json({ analysis, evidence: "AI-generated hypotheses based only on supplied public listing data; owner confirmation required." });
}

async function discoverBusinesses(url: URL, env: Env): Promise<Response> {
  if (!env.GOOGLE_MAPS_API_KEY) {
    return json({ error: "Business discovery is not configured yet. Add GOOGLE_MAPS_API_KEY as a Cloudflare Worker secret." }, 503);
  }

  const location = (url.searchParams.get("location") ?? "").trim();
  const term = (url.searchParams.get("query") ?? "").trim();
  const category = (url.searchParams.get("category") ?? "All categories").trim();
  if (!location || location.length > 120) return json({ error: "Enter a location (up to 120 characters)." }, 400);
  if (term.length > 100 || category.length > 60) return json({ error: "Search text is too long." }, 400);

  const categoryText = category === "All categories" ? "businesses, shops, clinics, hospitals, restaurants and local services" : category;
  const textQuery = [term || categoryText, category === "All categories" ? "" : category, "near " + location, "India"].filter(Boolean).join(" ");
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber,places.types,places.googleMapsUri"
    },
    body: JSON.stringify({ textQuery, maxResultCount: 20, regionCode: "IN", languageCode: "en" })
  });

  if (!response.ok) {
    return json({ error: response.status === 429 ? "The business search provider quota was reached. Try again later." : "The business search provider returned an error. Check API access and billing settings." }, 502);
  }

  const payload = await response.json() as { places?: Array<Record<string, any>> };
  const items = (payload.places ?? []).map(place => ({
    id: String(place.id ?? ""),
    name: String(place.displayName?.text ?? "Unnamed business"),
    address: String(place.formattedAddress ?? location),
    website: typeof place.websiteUri === "string" ? place.websiteUri : null,
    phone: typeof place.nationalPhoneNumber === "string" ? place.nationalPhoneNumber : null,
    types: Array.isArray(place.types) ? place.types : [],
    mapsUrl: typeof place.googleMapsUri === "string" ? place.googleMapsUri : null,
    websiteEvidence: place.websiteUri ? "Website listed by Places" : "No website listed by Places data"
  }));
  return json({ items, count: items.length, provider: "Google Places", evidenceNote: "Listings are provider-sourced. Confirm business details and website status before treating them as verified leads." });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (url.pathname === "/api/health") return json({ ok: true, service: "sandeep-business-hunter-api", environment: env.APP_ENV ?? "development" });
    if (url.pathname === "/api/config") return json({
      aiConfigured: Boolean(env.AI_GATEWAY_URL && env.AI_GATEWAY_API_KEY),
      databaseConfigured: Boolean(env.DB),
      discoveryConfigured: Boolean(env.GOOGLE_MAPS_API_KEY),
      authConfigured: Boolean(env.FIREBASE_WEB_API_KEY),
      aiConfigured: Boolean(env.AI_GATEWAY_URL && env.AI_GATEWAY_API_KEY)
    });
    if (url.pathname === "/api/research" && request.method === "POST") {
      if (!env.FIREBASE_WEB_API_KEY) return json({ error: "Firebase authentication is not configured on the API." }, 503);
      if (!await isFirebaseUser(request, env)) return json({ error: "Please sign in again to continue." }, 401);
      return researchBusiness(request, env);
    }
    if (url.pathname === "/api/discover" && request.method === "GET") {
      if (!env.FIREBASE_WEB_API_KEY) return json({ error: "Firebase authentication is not configured on the API." }, 503);
      if (!await isFirebaseUser(request, env)) return json({ error: "Please sign in again to continue." }, 401);
      return discoverBusinesses(url, env);
    }
    if ((url.pathname === "/api/leads" && (request.method === "GET" || request.method === "POST"))) {
      if (!env.FIREBASE_WEB_API_KEY) return json({ error: "Firebase authentication is not configured on the API." }, 503);
      if (!await isFirebaseUser(request, env)) return json({ error: "Please sign in again to continue." }, 401);
    }
    if (url.pathname === "/api/leads" && request.method === "GET") {
      if (!env.DB) return json({ items: [], mode: "demo", message: "Connect D1 to enable persistent lead storage." });
      const result = await env.DB.prepare("SELECT id,name,category,area,website,status,evidence,opportunity,score,notes,created_at FROM leads ORDER BY created_at DESC LIMIT 200").all();
      return json({ items: result.results, mode: "database" });
    }
    if (url.pathname === "/api/leads" && request.method === "POST") {
      if (!env.DB) return json({ error: "Database is not configured." }, 503);
      const body = await request.json() as Record<string, unknown>;
      const required = ["id","name","category","area"];
      if (required.some(key => typeof body[key] !== "string" || !(body[key] as string).trim())) return json({ error: "id, name, category and area are required." }, 400);
      await env.DB.prepare("INSERT INTO leads (id,name,category,area,website,status,evidence,opportunity,score,notes) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(body.id,body.name,body.category,body.area,body.website ?? null,body.status ?? "New",body.evidence ?? "Potential",body.opportunity ?? "",Number(body.score ?? 0),body.notes ?? "").run();
      return json({ ok: true, id: body.id }, 201);
    }
    return json({ error: "Not found" }, 404);
  }
};