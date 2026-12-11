interface Env {
  DB?: D1Database;
  APP_ENV?: string;
  AI_GATEWAY_URL?: string;
  AI_GATEWAY_API_KEY?: string;
  AI_GATEWAY_MODEL?: string;
  FIREBASE_WEB_API_KEY?: string;
  SERPAPI_API_KEY?: string;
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


async function chatWithAgent(request: Request, env: Env): Promise<Response> {
  if (!env.AI_GATEWAY_URL || !env.AI_GATEWAY_API_KEY) {
    return json({ error: "AI Agent is not configured. Add AI_GATEWAY_URL and AI_GATEWAY_API_KEY as Worker secrets." }, 503);
  }
  let body: { messages?: Array<{ role?: unknown; content?: unknown }> };
  try { body = await request.json() as typeof body; }
  catch { return json({ error: "Invalid JSON request." }, 400); }
  const input = body.messages;
  if (!Array.isArray(input) || input.length < 1 || input.length > 16) {
    return json({ error: "Send between 1 and 16 recent chat messages." }, 400);
  }
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const item of input) {
    if (!item || (item.role !== "user" && item.role !== "assistant") || typeof item.content !== "string" || !item.content.trim() || item.content.length > 4000) {
      return json({ error: "Each message must have a valid user or assistant role and text up to 4,000 characters." }, 400);
    }
    messages.push({ role: item.role, content: item.content.trim() });
  }
  if (messages[messages.length - 1].role !== "user") return json({ error: "The latest chat message must be from the user." }, 400);

  const response = await fetch(env.AI_GATEWAY_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "authorization": "Bearer " + env.AI_GATEWAY_API_KEY },
    body: JSON.stringify({
      model: env.AI_GATEWAY_MODEL || "auto",
      messages: [
        { role: "system", content: "You are Sandeep Business Hunter, a careful AI business development assistant for a small software studio. Help with ethical business research, software ideas, requirements, project planning, and proposal drafts. Use only facts provided in the conversation; never invent business details, customer reviews, revenue, technical problems, or contact information. Clearly label assumptions and hypotheses. Do not treat missing directory information as proof that a business lacks a service or website. Do not request patient data, private customer information, passwords, payment credentials, or other sensitive personal data. Do not send messages, make calls, or claim to have contacted anyone. Outreach must remain a draft for human review. Keep answers practical, clear, and age-appropriate." },
        ...messages
      ],
      temperature: 0.3,
      max_tokens: 1000
    })
  });
  if (!response.ok) return json({ error: "The AI Gateway returned an error. Check its endpoint, model and API key." }, 502);
  const result = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const reply = result.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) return json({ error: "The AI Gateway returned an empty response." }, 502);
  return json({ reply });
}

function overpassSelectors(category: string): string[] {
  const businessAmenity = "hospital|clinic|doctors|dentist|pharmacy|restaurant|cafe|fast_food|school|college|university|bank|atm|fuel|car_repair";
  switch (category) {
    case "Healthcare":
      return ['["amenity"~"hospital|clinic|doctors|dentist|pharmacy"]'];
    case "Retail":
      return ['["shop"]'];
    case "Food & restaurants":
      return ['["amenity"~"restaurant|cafe|fast_food|food_court"]'];
    case "Education":
      return ['["amenity"~"school|college|university|kindergarten"]'];
    case "Hospitality":
      return ['["tourism"~"hotel|guest_house|hostel"]'];
    case "Professional services":
      return ['["office"]'];
    case "Other local services":
      return ['["craft"]', '["amenity"~"bank|atm|fuel|car_repair"]'];
    default:
      return ['["shop"]', '["office"]', '["craft"]', '["tourism"~"hotel|guest_house|hostel"]', '["amenity"~"' + businessAmenity + '"]'];
  }
}

function addressFromTags(tags: Record<string, string>, fallback: string): string {
  const full = tags["addr:full"];
  if (full) return full;
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"] || tags["addr:neighbourhood"],
    tags["addr:city"] || tags["addr:town"] || tags["addr:village"]
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : fallback;
}

function categoryFromTags(tags: Record<string, string>, fallback: string): string {
  const key = ["amenity", "shop", "office", "craft", "tourism"].find(k => tags[k]);
  if (!key) return fallback;
  const value = tags[key].replaceAll("_", " ");
  return value.charAt(0).toUpperCase() + value.slice(1);
}


async function discoverSerpApi(url: URL, env: Env): Promise<Response | null> {
  if (!env.SERPAPI_API_KEY) return null;
  const location = (url.searchParams.get("location") ?? "").trim();
  const term = (url.searchParams.get("query") ?? "").trim();
  const category = (url.searchParams.get("category") ?? "All categories").trim();
  const searchTerm = term || (category === "All categories" ? "businesses" : category);
  const endpoint = new URL("https://serpapi.com/search.json");
  endpoint.search = new URLSearchParams({
    engine: "google_maps",
    type: "search",
    q: searchTerm + " in " + location,
    gl: "in",
    hl: "en",
    api_key: env.SERPAPI_API_KEY
  }).toString();
  try {
    const response = await fetch(endpoint.toString(), { headers: { "accept": "application/json" } });
    if (!response.ok) return null;
    const payload = await response.json() as {
      error?: string;
      local_results?: Array<{
        title?: string; type?: string; address?: string; phone?: string; website?: string;
        place_id?: string; data_id?: string; data_cid?: string;
        gps_coordinates?: { latitude?: number; longitude?: number };
      }>;
    };
    if (payload.error || !Array.isArray(payload.local_results)) return null;
    const items = payload.local_results.slice(0, 40).map((place, index) => {
      const name = place.title?.trim() || "Business listing";
      const address = place.address?.trim() || location;
      const coordinates = place.gps_coordinates;
      return {
        id: "serpapi-" + (place.place_id || place.data_id || place.data_cid || String(index)),
        name,
        category: place.type || (category === "All categories" ? "Local business" : category),
        address,
        website: place.website || null,
        phone: place.phone || null,
        types: place.type ? [place.type] : [],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + " " + address),
        websiteEvidence: place.website ? "Website listed in SerpApi Google Maps result" : "No website returned in this result",
        coordinates: typeof coordinates?.latitude === "number" && typeof coordinates?.longitude === "number"
          ? { lat: coordinates.latitude, lon: coordinates.longitude } : null
      };
    });
    return json({
      items,
      count: items.length,
      provider: "SerpApi · Google Maps",
      location,
      evidenceNote: "Search results may be incomplete or outdated. Verify business identity and contact details. Public phone numbers are not permission to send messages."
    });
  } catch {
    return null;
  }
}

async function discoverBusinesses(url: URL, env: Env): Promise<Response> {
  const serpApiResult = await discoverSerpApi(url, env);
  if (serpApiResult) return serpApiResult;
  const fallback = await discoverOpenStreetMap(url);
  if (!env.SERPAPI_API_KEY) return fallback;
  if (!fallback.ok) return fallback;
  const data = await fallback.json() as Record<string, unknown>;
  return json({ ...data, provider: "OpenStreetMap + Overpass API (SerpApi unavailable; fallback used)", fallbackNote: "SerpApi could not return results for this request, so the free OpenStreetMap fallback was used." });
}

async function discoverOpenStreetMap(url: URL): Promise<Response> {
  const location = (url.searchParams.get("location") ?? "").trim();
  const term = (url.searchParams.get("query") ?? "").trim();
  const category = (url.searchParams.get("category") ?? "All categories").trim();
  if (!location || location.length > 120) return json({ error: "Enter a location (up to 120 characters)." }, 400);
  if (term.length > 100 || category.length > 60) return json({ error: "Search text is too long." }, 400);
  try {
    const geocodeUrl = new URL("https://nominatim.openstreetmap.org/search");
    geocodeUrl.search = new URLSearchParams({ format: "jsonv2", limit: "1", countrycodes: "in", q: location }).toString();
    const geocodeResponse = await fetch(geocodeUrl, {
      headers: { "accept": "application/json", "user-agent": "SandeepBusinessHunter/1.0 (public business discovery)" }
    });
    if (geocodeResponse.status === 429) return json({ error: "Location search is temporarily rate-limited. Please wait a little and try again." }, 429);
    if (!geocodeResponse.ok) return json({ error: "The free location lookup service is temporarily unavailable. Try again later." }, 502);
    const locations = await geocodeResponse.json() as Array<{ lat: string; lon: string; display_name?: string }>;
    const point = locations[0];
    if (!point) return json({ error: "Location not found. Try a more specific city, area or locality in India." }, 404);

    const selectors = overpassSelectors(category);
    const clauses = selectors.map(selector =>
      "nwr(around:5000," + Number(point.lat) + "," + Number(point.lon) + ")[\"name\"]" + selector + ";"
    ).join("\n");
    const overpassQuery = "[out:json][timeout:25];(" + clauses + ");out center tags 40;";
    const overpassResponse = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "content-type": "text/plain;charset=UTF-8", "accept": "application/json" },
      body: overpassQuery
    });
    if (overpassResponse.status === 429 || overpassResponse.status === 504) {
      return json({ error: "The free OpenStreetMap search service is busy. Please wait and try again." }, 503);
    }
    if (!overpassResponse.ok) return json({ error: "OpenStreetMap business data is temporarily unavailable. Try again later." }, 502);
    const payload = await overpassResponse.json() as { elements?: Array<{ type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };
    const needle = term.toLocaleLowerCase();
    const items = (payload.elements ?? []).map(element => {
      const tags = element.tags ?? {};
      const name = tags.name || "Unnamed business";
      const categoryName = categoryFromTags(tags, category === "All categories" ? "Local business" : category);
      const website = tags.website || tags["contact:website"] || null;
      const phone = tags.phone || tags["contact:phone"] || null;
      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      return {
        id: element.type + "-" + element.id,
        name,
        category: categoryName,
        address: addressFromTags(tags, point.display_name || location),
        website,
        phone,
        types: Object.entries(tags).filter(([key]) => ["amenity", "shop", "office", "craft", "tourism"].includes(key)).map(([key, value]) => key + ":" + value),
        mapsUrl: "https://www.openstreetmap.org/" + element.type + "/" + element.id,
        websiteEvidence: website ? "Website listed in OpenStreetMap" : "No website listed in OpenStreetMap data",
        coordinates: typeof lat === "number" && typeof lon === "number" ? { lat, lon } : null
      };
    }).filter(item => !needle || (item.name + " " + item.category + " " + item.address + " " + item.types.join(" ")).toLocaleLowerCase().includes(needle));
    return json({
      items,
      count: items.length,
      provider: "OpenStreetMap + Overpass API",
      location: point.display_name || location,
      evidenceNote: "Community-maintained OpenStreetMap data may be incomplete or outdated. Confirm business details and contact information before treating listings as verified leads."
    });
  } catch {
    return json({ error: "Business discovery could not reach the free map data services. Please try again shortly." }, 502);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (url.pathname === "/api/health") return json({ ok: true, service: "sandeep-business-hunter-api", environment: env.APP_ENV ?? "development" });
    if (url.pathname === "/api/config") return json({
      databaseConfigured: Boolean(env.DB),
      discoveryConfigured: true,
      discoveryProvider: env.SERPAPI_API_KEY ? "SerpApi · Google Maps (OpenStreetMap fallback)" : "OpenStreetMap + Overpass API",
      authConfigured: Boolean(env.FIREBASE_WEB_API_KEY),
      aiConfigured: Boolean(env.AI_GATEWAY_URL && env.AI_GATEWAY_API_KEY)
    });
    if (url.pathname === "/api/agent/chat" && request.method === "POST") {
      if (!env.FIREBASE_WEB_API_KEY) return json({ error: "Firebase authentication is not configured on the API." }, 503);
      if (!await isFirebaseUser(request, env)) return json({ error: "Please sign in again to continue." }, 401);
      return chatWithAgent(request, env);
    }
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