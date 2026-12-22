# LinkLens

A browser-only URL literacy lab built for ConstructEd 2026 with React, TypeScript, Vite, Tailwind CSS and Vitest. Learners compare the part of an address that catches their eye with the part the browser uses to identify the site.

## Run locally

Use Node.js 22.12+ or 24 and npm. Run these commands from the repository root, stopping the dev server with Ctrl+C before building in the same terminal.

```sh
npm install
npm test
npm run dev
npm run build
npm run preview
```

`npm test` runs Vitest once. `npm run build` checks TypeScript and writes the static app to `dist/`. No server-side API, secrets or environment file are required.

## Learning path

| Stage | Activity | Completion |
| --- | --- | --- |
| `#pre-check` | Pick the owner domain in three URLs and rate confidence from 25% to 100%. Feedback waits until all three answers are locked. | Finish three questions. |
| `#url-x-ray` | Try six presets or enter a URL. Inspect the colored components, warning flags and decoded host characters. | Select Step 3 or continue to Lab 2. |
| `#attacker-forge` | Compare a desktop address bar with a 260px preview. Combine four clues and check the parsed domain and Punycode. | Try the subdomain, username and lookalike switches. |
| `#click-the-trap` | Answer six new questions. For the PayPal lookalike, both the domain and identity answer must be correct. Each lock reveals an explanation. | Finish six questions to unlock the report and CSV. |

All stages remain accessible. Tab switches preserve work in progress. The Forge uses fixed [reserved practice hosts](https://www.iana.org/assignments/special-use-domain-names/special-use-domain-names.xhtml). Mobile clipping is an illustration and actual browser displays vary. No practice address is visited, fetched or shared.

## Results and privacy

- Locked attempts are stored on this browser under `linklens:pre:v1` and `linklens:post:v1`. Lab completion and the discovery checklist use `linklens:labs:v1`. The free-text X-Ray input stays in memory. When storage is unavailable, keep the page open.
- The report compares complete quizzes. A skipped or partial Pre-Check leaves the Lab 3 score visible on its own. Each blind spot is inferred from a response. The two short quizzes measure different examples and cannot establish lasting learning.
- Calibration gap is mean confidence minus accuracy. The verdict counts ±5 percentage points as well-calibrated. Brier score averages the squared difference between each confidence fraction and its 0/1 outcome. Lower is better.
- **Download Session CSV** exports the current locked attempts from both phases with columns `timestamp,phase,url_id,clicked_segment,correct,confidence,misconception_tag`. Timestamps are ISO UTC, with blanks for legacy records. Confidence is an integer percentage. An apostrophe protects formula-like text. The identity check affects the score and misconception tag. No participant identifier is added.
- Export before starting another pilot. **Retake Lab 3** clears just the post-check. **Reset All Progress** asks for confirmation and clears all three LinkLens keys on this device.

## Parser scope

[The parser](src/core/urlParser.ts) preserves the original HTTP(S) components and uses the browser URL API for validation and host normalization. It assumes HTTPS when the scheme is missing. [Punycode helpers](src/core/punycode.ts) support ASCII encoding and decoded inspection.

The owner estimate uses a subset of public and hosted suffixes. Unknown multi-part rules can shift the boundary. IP addresses and `localhost` are shown directly. Brand tokens and selected Cyrillic and Greek lookalikes are clues. The app cannot verify legal ownership, redirects or safety.

## Deployment

- **Vercel** — Import the repository, choose the [Vite preset](https://vercel.com/docs/frameworks/frontend/vite), leave the project root at the repository root, set `npm run build` and `dist`, then deploy.
- **GitHub Pages** — Check [private repository plan support](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Under Settings → Pages, select GitHub Actions. Add the [Vite Pages workflow](https://vite.dev/guide/static-deploy.html#github-pages) to `.github/workflows/deploy.yml` on `main`. Use Node 24, `npm ci`, `npm test` and `npm run build`, upload `dist` as the Pages artifact and deploy it. Verify the published project URL and refresh `#click-the-trap`. The existing relative Vite base and hash routes support repository subpaths without a rewrite.

## Research

- Reynolds et al., [Measuring Identity Confusion with Uniform Resource Locators](https://zanema.com/papers/chi20_urlconfusion.pdf), CHI 2020. The opening figures round 96.81% self-reported URL reading ability and 54.1% median target identification.
- Albakry et al., [What is this URL’s Destination? Empirical Evaluation of Users’ URL Reading](https://tulipslab.org/papers/albakry2020.pdf), CHI 2020. Power users got 25.4% of brand-in-subdomain questions right. In one username example, 14.7% identified the destination.
- Thompson et al., [The Web’s Identity Crisis](https://www.usenix.org/conference/usenixsecurity19/presentation/thompson), USENIX Security 2019. Browser identity indicators and user judgments.
- Hu et al., [Assessing Browser-level Defense against IDN-based Phishing](https://www.usenix.org/conference/usenixsecurity21/presentation/hu-hang), USENIX Security 2021. Table 7 reports 42.3% and 48.8% false acceptances across two sets of lookalike addresses.
- Canova et al., [NoPhish App Evaluation](https://www.ndss-symposium.org/ndss2015/ndss-2015-usec-programme/nophish-app-evaluation-lab-and-retention-study/), USEC at NDSS 2015. URL training and retention.
- Ho et al., [Understanding the Efficacy of Phishing Training in Practice](https://doi.org/10.1109/SP61157.2025.00076), IEEE S&P 2025. Real-world training outcomes and limits of immediate assessment.

[Hero illustration prompt](docs/illustration.md)
