# LinkLens

A client-side URL literacy exercise for ConstructEd 2026. Take the three-question Pre-Check, compare confidence with accuracy, then explore addresses in URL X-Ray. Labs 2 and 3 are Day 2 placeholders.

## Local setup

Use Node.js 22.12+ or Node.js 24 with npm. From the project directory, run the following commands. Stop the development server with Ctrl+C before running the last command in the same shell.

```sh
npm install
npm test
npm run dev
npm run build
```

Vitest runs once. The build type-checks TypeScript and emits a static site in `dist/`. Use `npm run preview` to inspect it locally. Vercel can use the Vite preset. For GitHub Pages, publish the contents of `dist/`. Relative assets and hash navigation support repository subpaths.

## How it works

- React, Vite, TypeScript and Tailwind CSS run entirely in the browser. Practice links are never fetched. Only locked Pre-Check answers persist in `localStorage` under `linklens:pre:v1`. Retaking clears those answers. The 30 seconds is suggested pacing.
- [The parser](src/core/urlParser.ts) splits HTTP(S) components before browser URL normalization so displayed segments retain their spelling and delimiters. It assumes HTTPS when missing. The native URL API handles validation and IDNA, with [RFC 3492 helpers](src/core/punycode.ts) for Punycode.
- “Real Owner Domain” estimates eTLD+1 using selected common public and hosted suffixes. Unlisted suffix rules can give incorrect boundaries. IP addresses use the normalized IP, and `localhost` stays intact. Brand matching and selected Cyrillic and Greek lookalikes are teaching heuristics. LinkLens cannot verify legal ownership, redirects or safety.

The opening figures are from Reynolds et al., [Measuring Identity Confusion with Uniform Resource Locators](https://zanema.com/papers/chi20_urlconfusion.pdf), CHI 2020. See also [the HTTPS indicator explanation](https://blog.chromium.org/2023/05/an-update-on-lock-icon.html) and the [hero illustration prompt](docs/illustration.md).
