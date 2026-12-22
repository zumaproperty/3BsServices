// Fails if a page links to a file in site/ that doesn't exist.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "../site");
const isFile = (path) => existsSync(path) && statSync(path).isFile();

const pages = readdirSync(site, { recursive: true })
  .filter((name) => name.endsWith(".html"))
  .map((name) => join(site, name));

const broken = [];
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  for (const [, , link] of html.matchAll(/\s(?:href|src)=(["'])(.*?)\1/g)) {
    // Skip other sites, mailto:, tel: and links within the same page.
    if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) continue;

    const path = decodeURIComponent(link.split(/[?#]/)[0]);
    const target = path.startsWith("/") ? join(site, path) : resolve(dirname(page), path);
    // Cloudflare serves /about from about.html or about/index.html.
    const candidates = [target, `${target}.html`, join(target, "index.html")];
    if (!candidates.some(isFile)) broken.push(`${relative(site, page)}: ${link}`);
  }
}

if (!isFile(join(site, "index.html"))) broken.push("site/index.html is missing");

if (broken.length > 0) {
  console.error(`Broken links:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(`Checked links in ${pages.length} pages.`);
