/* Lege artist page — content API (Cloudflare Worker + KV)
   Routes:
     GET  /content      public content JSON
     GET  /status       {claimed:boolean}
     POST /claim        {code,password}   first-time password setup (needs SETUP_CODE secret)
     POST /auth         {password}        check the password
     POST /save         {content}         save content (X-Pass header)
     POST /upload       {data:dataURL}    save an image (X-Pass header) -> {url}
     GET  /img/<id>     image bytes
*/

const MAX_CONTENT = 300000;      // ~300 KB of JSON
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const PBKDF2_ITER = 150000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    try {
      if (url.pathname === "/content" && request.method === "GET") return await getContent(env, cors);
      if (url.pathname === "/status" && request.method === "GET") return await getStatus(env, cors);
      if (url.pathname === "/claim" && request.method === "POST") return await claim(request, env, cors);
      if (url.pathname === "/auth" && request.method === "POST") return await auth(request, env, cors);
      if (url.pathname === "/save" && request.method === "POST") return await save(request, env, cors);
      if (url.pathname === "/upload" && request.method === "POST") return await upload(request, env, cors);
      if (url.pathname.startsWith("/img/") && request.method === "GET") return await getImage(url, env, cors);
      return json({ error: "not found" }, 404, cors);
    } catch (err) {
      return json({ error: String(err && err.message ? err.message : err) }, 500, cors);
    }
  },
};

function corsHeaders(request, env) {
  const allowed = env.ALLOWED_ORIGIN || "*";
  const origin = request.headers.get("Origin") || "";
  const allow = allowed === "*" ? "*" : (origin === allowed || origin === allowed.replace(/\/$/, "") ? origin : allowed);
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-Pass",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function getContent(env, cors) {
  const body = await env.SITE.get("site");
  if (!body) return json({ error: "empty" }, 404, cors);
  return new Response(body, {
    headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=30" },
  });
}

async function getStatus(env, cors) {
  const auth = await env.SITE.get("auth");
  return json({ claimed: !!auth }, 200, cors);
}

async function claim(request, env, cors) {
  if (await env.SITE.get("auth")) return json({ error: "already claimed" }, 409, cors);
  const body = await request.json().catch(() => null);
  if (!body || !body.code || !body.password) return json({ error: "code and password required" }, 400, cors);
  if (String(body.password).length < 6) return json({ error: "password too short" }, 400, cors);
  if (!env.SETUP_CODE) return json({ error: "setup not configured" }, 500, cors);
  if (!timingSafeEqual(String(body.code), String(env.SETUP_CODE))) {
    await bumpFail(env, request);
    return json({ error: "bad setup code" }, 401, cors);
  }
  const salt = randomHex(16);
  const hash = await derive(String(body.password), salt, PBKDF2_ITER);
  await env.SITE.put("auth", JSON.stringify({ salt, hash, iter: PBKDF2_ITER, at: new Date().toISOString() }));
  return json({ ok: true }, 200, cors);
}

async function auth(request, env, cors) {
  const body = await request.json().catch(() => null);
  if (!body || !body.password) return json({ error: "password required" }, 400, cors);
  const fails = await getFails(env, request);
  if (fails >= 12) return json({ error: "too many tries, wait a bit" }, 429, cors);
  const ok = await checkPass(String(body.password), env);
  if (!ok) {
    await bumpFail(env, request);
    return json({ error: "wrong password" }, 401, cors);
  }
  await env.SITE.delete(failKey(request));
  return json({ ok: true }, 200, cors);
}

async function save(request, env, cors) {
  const pass = request.headers.get("X-Pass") || "";
  if (!pass || !(await checkPass(pass, env))) return json({ error: "unauthorized" }, 401, cors);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.content !== "object" || body.content === null) return json({ error: "content required" }, 400, cors);
  const payload = JSON.stringify(body.content);
  if (payload.length > MAX_CONTENT) return json({ error: "content too big" }, 413, cors);
  await env.SITE.put("site", payload);
  return json({ ok: true, bytes: payload.length, saved_at: new Date().toISOString() }, 200, cors);
}

async function upload(request, env, cors) {
  const pass = request.headers.get("X-Pass") || "";
  if (!pass || !(await checkPass(pass, env))) return json({ error: "unauthorized" }, 401, cors);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.data !== "string") return json({ error: "data required" }, 400, cors);
  const m = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(body.data);
  if (!m) return json({ error: "unsupported image" }, 400, cors);
  const bytes = base64ToBytes(m[3]);
  if (bytes.byteLength > MAX_IMAGE_BYTES) return json({ error: "image too big" }, 413, cors);
  const ext = m[2] === "jpeg" ? "jpg" : m[2];
  const id = randomHex(12);
  await env.SITE.put("img:" + id, bytes, { metadata: { ct: m[1] } });
  const origin = new URL(request.url).origin;
  return json({ url: `${origin}/img/${id}.${ext}` }, 200, cors);
}

async function getImage(url, env, cors) {
  const name = url.pathname.slice(5).split(".")[0];
  if (!/^[a-f0-9]{8,32}$/.test(name)) return json({ error: "bad id" }, 400, cors);
  const { value, metadata } = await env.SITE.getWithMetadata("img:" + name, { type: "arrayBuffer" });
  if (!value) return json({ error: "not found" }, 404, cors);
  return new Response(value, {
    headers: {
      ...cors,
      "content-type": (metadata && metadata.ct) || "image/jpeg",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}

/* ---------- auth helpers ---------- */

async function checkPass(password, env) {
  const raw = await env.SITE.get("auth");
  if (!raw) return false;
  let auth;
  try { auth = JSON.parse(raw); } catch (e) { return false; }
  const hash = await derive(password, auth.salt, auth.iter || PBKDF2_ITER);
  return timingSafeEqual(hash, auth.hash);
}

async function derive(password, saltHex, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: iter, hash: "SHA-256" },
    key,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length) return false;
  let out = 0;
  for (let i = 0; i < x.length; i++) out |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return out === 0;
}

function failKey(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return "fail:" + ip;
}
async function getFails(env, request) {
  const v = await env.SITE.get(failKey(request));
  return v ? parseInt(v, 10) || 0 : 0;
}
async function bumpFail(env, request) {
  const n = (await getFails(env, request)) + 1;
  await env.SITE.put(failKey(request), String(n), { expirationTtl: 3600 });
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}
function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
