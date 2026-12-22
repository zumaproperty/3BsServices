import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import worker from "../src/worker.js";

const site = new URL("../site/", import.meta.url);

// Stands in for Cloudflare's file server.
const ASSETS = {
  async fetch(request) {
    const name = new URL(request.url).pathname.slice(1) || "index.html";
    const file = [name, `${name}.html`].map((f) => new URL(f, site)).find((f) => existsSync(f));
    return file ? new Response(readFileSync(file)) : new Response("missing", { status: 404 });
  },
};
const env = { ASSETS, PREVIEW_PASSWORD: "correct horse" };

const get = (path, cookie, environment = env) =>
  worker.fetch(new Request(`https://example.com${path}`, { headers: cookie ? { Cookie: cookie } : {} }), environment);

const logIn = (password, environment = env) =>
  worker.fetch(
    new Request("https://example.com/login", { method: "POST", body: new URLSearchParams({ password }) }),
    environment,
  );

const cookieFrom = (response) => response.headers.get("Set-Cookie").split(";")[0];
const files = readdirSync(site, { recursive: true });

test("the home page is the coming soon page without the password", async () => {
  const response = await get("/");
  assert.equal(response.status, 200);
  assert.match(await response.text(), /coming soon/);
});

test("every file in site/ except robots.txt needs the password", async () => {
  for (const file of files.filter((name) => name !== "robots.txt")) {
    for (const path of [`/${file}`, `/${file.replace(/\.html$/, "")}`]) {
      const response = await get(path);
      assert.equal(response.status, 302, path);
      assert.equal(await response.text(), "", path);
    }
  }
});

test("the right password opens the site and keeps it out of search engines", async () => {
  const response = await logIn("correct horse");
  assert.equal(response.status, 303);
  assert.match(response.headers.get("Set-Cookie"), /HttpOnly; Secure/);

  const page = await get("/", cookieFrom(response));
  assert.equal(await page.text(), readFileSync(new URL("index.html", site), "utf8"));
  assert.equal(page.headers.get("X-Robots-Tag"), "noindex, nofollow");
  assert.equal(page.headers.get("Cache-Control"), "private, no-store");
});

test("a wrong or empty password is refused", async () => {
  for (const password of ["wrong", ""]) {
    const response = await logIn(password);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("Set-Cookie"), null);
    assert.match(await response.text(), /<details open>[^]*role="alert">/);
  }
});

test("nobody gets in while no password is set", async () => {
  assert.equal((await logIn("", { ASSETS })).status, 401);
  assert.equal((await logIn("undefined", { ASSETS })).status, 401);
  const cookie = cookieFrom(await logIn("correct horse"));
  assert.equal((await get("/services", cookie, { ASSETS })).status, 302);
});

test("a forged, expired or old-password cookie is refused", async () => {
  const cookie = cookieFrom(await logIn("correct horse"));
  const [, expires, signature] = cookie.match(/=(\d+)\.(.+)/);
  assert.equal((await get("/services", `preview=${Number(expires) + 1}.${signature}`)).status, 302);
  assert.equal((await get("/services", `preview=1.${signature}`)).status, 302);
  assert.equal((await get("/services", cookie, { ASSETS, PREVIEW_PASSWORD: "new one" })).status, 302);
});

test("Cloudflare runs the password check before serving any file", () => {
  const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  assert.match(config, /^\s*"run_worker_first": true,?$/m);
});
