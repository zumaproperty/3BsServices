// Shows everyone the "coming soon" page, and the real site only to people who
// have entered the password. The password is the PREVIEW_PASSWORD secret in
// Cloudflare. While that isn't set, nobody can get in.

const COOKIE = "preview";
const SESSION = new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{1,12})\\.([0-9a-f]{64})(?:;|$)`);
const MAX_AGE = 30 * 24 * 60 * 60; // 30 days, in seconds
const encoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/robots.txt") return env.ASSETS.fetch(request);

    if (pathname === "/login" && request.method === "POST") return logIn(request, env);

    if (await isLoggedIn(request, env)) {
      return withPrivateHeaders(await env.ASSETS.fetch(request));
    }

    if (pathname === "/") return comingSoon(request, env);
    return redirect("/", 302);
  },
};

async function logIn(request, env) {
  const form = await request.formData().catch(() => null);
  const password = form?.get("password");
  if (!env.PREVIEW_PASSWORD || typeof password !== "string" || password === "") {
    return comingSoon(request, env, { failed: true });
  }

  // Comparing signatures instead of the passwords avoids leaking timing.
  const attempt = await sign(password, "login");
  if (!(await verify(env.PREVIEW_PASSWORD, "login", attempt))) {
    return comingSoon(request, env, { failed: true });
  }

  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const signature = toHex(await sign(env.PREVIEW_PASSWORD, `session:${expires}`));
  const response = redirect("/", 303);
  response.headers.set(
    "Set-Cookie",
    `${COOKIE}=${expires}.${signature}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
  );
  return response;
}

async function isLoggedIn(request, env) {
  if (!env.PREVIEW_PASSWORD) return false;
  const cookies = request.headers.get("Cookie") ?? "";
  const match = cookies.match(SESSION);
  if (!match) return false;
  const [, expires, signature] = match;
  if (Number(expires) < Date.now() / 1000) return false;
  return verify(env.PREVIEW_PASSWORD, `session:${expires}`, fromHex(signature));
}

async function comingSoon(request, env, { failed = false } = {}) {
  const page = await env.ASSETS.fetch(new Request(new URL("/coming-soon", request.url)));
  let html = await page.text();
  if (failed) {
    html = html.replace("<details>", "<details open>").replace('role="alert" hidden', 'role="alert"');
  }
  return new Response(html, {
    status: failed ? 401 : 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function withPrivateHeaders(response) {
  const copy = new Response(response.body, response);
  copy.headers.set("Cache-Control", "private, no-store");
  copy.headers.set("X-Robots-Tag", "noindex, nofollow");
  return copy;
}

function redirect(location, status) {
  return new Response(null, { status, headers: { Location: location, "Cache-Control": "no-store" } });
}

function hmacKey(secret, usage) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

async function sign(secret, message) {
  return new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), encoder.encode(message)));
}

async function verify(secret, message, signature) {
  return crypto.subtle.verify("HMAC", await hmacKey(secret, "verify"), signature, encoder.encode(message));
}

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex) => Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16));
