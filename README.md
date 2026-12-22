# 3 B's Services website

The pages are plain HTML and CSS in `site/`.
The live site is at <https://3bsservices.still-water-277d.workers.dev>.

## How a change goes live

1. Open a pull request into `main`.
2. GitHub runs `npm run check`: valid HTML, no broken internal links, and a trial deploy.
3. If the check passes, the pull request merges by itself.
4. Cloudflare Workers deploys `main`.

To hold a change back, open the pull request as a **draft**. It merges after you
mark it ready for review and the check passes.

A push straight to `main` skips the pull request check. Setting Cloudflare's build
command to `npm run check` stops a broken push from being deployed.

## Work on it locally

```sh
npm install
npm run dev     # preview the site
npm run check   # run the same checks as GitHub
```
