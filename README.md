# 3 B's Services website

The site is <https://3bsservices.com>. Its pages are plain HTML, CSS and JavaScript in `site/`.

## The password

Until launch, visitors see only `site/coming-soon.html`. The real site shows after
someone enters the password under "Owner preview", and stays open for 30 days on
that device. `src/worker.js` checks the password for every file.

The password is a secret named `PREVIEW_PASSWORD` in Cloudflare, under the Worker's
**Settings > Variables and Secrets**. Never put it in this repository. Changing it
signs everyone out. While it isn't set, nobody can get in.

The pages in `site/` are a draft with made-up details. Don't remove the password
until those are replaced.

## How a change goes live

1. Open a pull request into `main`.
2. GitHub runs `npm run check`: valid HTML, no broken internal links, a working password check, and a trial deploy.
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
