interface Env {
  DB?: D1Database;
  APP_ENV?: string;
  AI_GATEWAY_URL?: string;
  AI_GATEWAY_API_KEY?: string;
}

const headers = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,authorization" };

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (url.pathname === "/api/health") return json({ ok: true, service: "sandeep-business-hunter-api", environment: env.APP_ENV ?? "development" });
    if (url.pathname === "/api/config") return json({ aiConfigured: Boolean(env.AI_GATEWAY_URL && env.AI_GATEWAY_API_KEY), databaseConfigured: Boolean(env.DB) });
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