# Notre Dame Polo Designer

## Current Replit source — synchronized application

This repository now includes the current **React/TypeScript Notre Dame Polo Designer** source from Replit. The current application is in `artifacts/nd-polo-designer`, not the older root-level HTML/JavaScript prototype.

### Current source structure

- `artifacts/nd-polo-designer/`: React 19, Vite 7, TypeScript, Tailwind CSS, React Query, and the live polo preview.
- `artifacts/nd-polo-designer/src/App.tsx`: customization form, front/back controls, submission, and confirmation summary.
- `artifacts/nd-polo-designer/src/components/polo-fabric.tsx`: canvas-based fabric recoloring and country-inspired hem rendering.
- `artifacts/nd-polo-designer/src/components/embroidery-text.tsx`: replaces each typed N with the interlocking ND mark; no standalone chest logo is added.
- `artifacts/nd-polo-designer/src/lib/country-patterns.ts`: curated country/city alias matching for flag-inspired hem colors.
- `artifacts/nd-polo-designer/public/images/`: polo images and transparent ND logo assets.
- `artifacts/api-server/`: Express 5 backend; `src/routes/design-requests.ts` validates and saves design requests.
- `lib/api-spec/`: OpenAPI contract and code generation; `lib/api-client-react/` and `lib/api-zod/`: generated client and validation.
- `lib/db/`: PostgreSQL/Drizzle schema and database access.
- `artifacts/mockup-sandbox/`: the Replit design preview sandbox, separate from the user-facing app.
- `scripts/`, `.replit`, and per-artifact configuration: workspace tooling and Replit configuration.

### Working flow and limitations

1. Choose one of **12 polo colors** and four thread colors.
2. Enter embroidery text, with a live **24-character counter/limit**. Each N is rendered as the ND mark directly on the polo; empty input leaves the chest blank.
3. Inspect front/back views without losing entered details. Recognized country/city text selects a flag-inspired hem on both views. Unrecognized text uses a neutral geometric hem. This is curated matching, not nationality inference or AI.
4. Supply a required name and email, plus optional notes. Missing/blank required values disable submission; native email validation checks address format. The API validates its request schema.
5. A successful API request inserts a PostgreSQL design-request record and displays its reference and design summary. Request errors are shown without clearing form data.

**No live AI model is connected.** The current React app does not yet have a font picker or the requested simulated font assistant. The assistant in the legacy source below is not part of the React app.

**Email confirmation is not implemented.** Connecting Resend alone does not send emails; verified sender configuration and the application email flow remain unfinished. This source does not send emails, take payments, place orders, or notify a design/fulfillment team. The current confirmation's review-queue wording should not be treated as evidence of a staffed review process. It does not yet include all requested prototype-only disclosure/edit-before-confirmation improvements.

The preview is illustrative, not a production embroidery proof. Generated hem motifs use flag colors; they do not reproduce every national flag exactly. Saving a record does not verify delivery or human review.

### Development and checks

Use **pnpm**, not `npm install` or the legacy root `package-lock.json`. The latter is retained as historical material, not the current dependency lock. Node.js 24 is used in the Replit workspace.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm run typecheck
PORT=25719 BASE_PATH=/ pnpm --filter @workspace/nd-polo-designer run dev
```

The API requires `DATABASE_URL` configured privately and its own `PORT`. Set up the PostgreSQL schema using `pnpm --filter @workspace/db run push` only against an intended development database, reviewing any proposed changes first. Start the API separately:

```sh
PORT=3001 pnpm --filter @workspace/api-server run dev
```

Replit's managed artifact routing connects the web app to `/api`; outside Replit, configure an equivalent reverse proxy for `/api` to the API server. Starting Vite alone does not supply the backend or a database. Never commit database URLs or other secrets.

Checks actually run for this source synchronization:

| Check | Actual result |
| --- | --- |
| `pnpm run typecheck` in current Replit workspace | Passed, including shared libraries, app, API, sandbox, and scripts |
| `PORT=25719 BASE_PATH=/ pnpm --filter @workspace/nd-polo-designer run build` | Passed; nonfatal existing tooltip sourcemap warning |
| `pnpm --filter @workspace/api-server run build` | Passed |
| `node --test tests/design.test.js` in synchronized repository | 7 passed, 0 failed; these exercise **legacy prototype logic only**, not the React app |
| Playwright browser/live suites | Preserved unchanged; **not run for this synchronization** |

An initial attempt to run the legacy tests with `--experimental-default-type=module` was rejected by Node 24 before any tests ran. Retrying with the supported `node --test` command passed all seven tests; after synchronization it emits a harmless module-type detection warning.

### Preserved repository material

`tests/`, `playwright.config.js`, and `playwright.live.config.js` are preserved unchanged. The root `app.js`, `design.js`, `index.html`, `server.js`, `styles.css`, and `package-lock.json` are retained legacy material, **not the active React implementation**. The old browser tests target that implementation, and the live test configuration targets an existing published URL; neither suite is evidence that the synchronized source was deployed. The current root `package.json` and `.replit` are the Replit workspace configurations, so historical `npm start` / `npm run test:*` commands below are not the current workspace commands.

This synchronization does **not** publish or redeploy the app, copy database records, export integration credentials, or verify that any existing published site matches this source.

---

## Historical README — retained for context, not current status

The following original documentation and its test results describe an earlier review. Its feature counts, source-status warnings, deployment claims, and proposed work are historical. Refer to the sections above for the actual synchronized source and checks.

A prototype that lets Notre Dame polo wearers customize polo and embroidery colors, preview embroidery text in real time, and submit a design request.

**Open the prototype:** [notre-dame-polo-designer.replit.app](https://notre-dame-polo-designer.replit.app/)

**Repository:** [kuriofoolio/genai-practice](https://github.com/kuriofoolio/genai-practice)

Prepared for [Project Prototype and MVP](https://docs.google.com/document/d/156NghaV60Znr3fHaeuchB1I_okdP_9gYGvlTY2W_fvo/edit?tab=t.0). The target user wants to see their personalized polo before submitting a design idea. The intended product also allows font customization; that feature exists in the earlier local prototype but is **not yet available on the published Replit site**.

## First working slice

The published prototype opens directly into the design tool:

1. Choose White, Royal blue, Navy, Forest, or Gold for the polo.
2. Enter embroidery text, up to 24 characters, and select a thread color. The front-view preview updates immediately; Front and Back buttons switch the polo view.
3. Enter a name and email address, with an optional note.
4. Click **Send to the design team**. After a successful server response, the interface shows a request reference and a summary of the submitted design.
5. Click **Create another design** to return to the starting state.

The live site was reachable without signing in during the review on **2026-10-19**. Its confirmation screen was tested with an intercepted, simulated server response; delivery to a real design team was not tested or verified.

## AI role and transparency

**Intended AI role:** A styling assistant would recommend an embroidery font from the user's occasion, desired style, and text, explain the recommendation, and flag readability concerns. This is the intended role of AI inside the product; AI-assisted coding is separate.

**Working on the published site:** Polo and thread color selection, live text preview, front/back views, a 24-character limit, required contact fields, and a request-submission interface.

**Not implemented on the published site:** There is currently no visible AI assistant, AI recommendation, or font picker. The deployed interface should not be described as having simulated AI. A clearly labeled prewritten recommendation would demonstrate the intended AI experience within this milestone's scope, but it still needs to be added there.

**Earlier local prototype:** The source currently in this workspace includes four fonts and an occasion-based assistant labeled **SIMULATED AI**, using curated rules rather than a model. It also creates a local downloadable receipt. That is a separate implementation, not evidence that the published Replit app has these features.

**Testing simulation:** The live UI tests intercept the design-request POST and return a synthetic confirmation. This verifies the frontend experience only; it is not evidence that the deployed backend is simulated or that requests are stored, emailed, or reviewed. No test messages were sent to a team.

## Three test results

Test target: the **published Replit interface**, reviewed on **2026-10-19**. **All three browser tests passed.** Tests use fictional contact details and block outgoing write requests. The typical and challenge cases receive a simulated successful response; the invalid case verifies that submission is prevented.

| Test | Input or action | What happened | Result |
| --- | --- | --- | --- |
| Typical case | Enter `ND CLASS OF 2027`, choose a Navy polo with gold thread, enter test contact details, submit, then create another design. | Preview and caption updated. The intercepted request contained the chosen text/colors; the simulated response produced “Request received,” a reference, and the matching summary. Starting again restored `NOTRE DAME`. | Pass — UI with simulated response |
| Challenge case | Enter `CLASS OF 2027 & FRIENDS!` (24 characters), switch to Back and return to Front, then submit with test contact details. | Counter showed 24 / 24. Switching views preserved the text, and the simulated successful response displayed the complete text in the confirmation. This does not verify actual stitch readability. | Pass — UI with simulated response |
| Invalid or empty case | Leave contact fields blank; then try empty/whitespace-only embroidery; then enter `ND` with email `not-an-email`. | Missing fields and blank embroidery disabled submission. Malformed email triggered the browser's email validation. No design-request POST was made and no confirmation appeared. | Pass |

These cases assess the current deployed interaction. Font customization and AI styling remain missing features even if the available interaction passes its UI tests. Backend delivery is outside the verified test boundary.

### Reproduce the live UI tests

```sh
npm ci
npx playwright install chromium
npm run test:live
```

The three tests are in `tests/live/deployed.spec.js`, using `playwright.live.config.js`. Submission interception is explicit in the setup and prevents real requests. Internet access is needed to load the deployed site and install test tools. Rerun after republishing; current results do not cover future changes.

## Known limitations

1. **The deployed app has no font selection.** Embroidery text uses a fixed font, so the live site does not yet deliver the central customization promised in the original idea. Add font choices, update the preview instantly, and include the selected font in the request and confirmation.
2. **The product's AI role is still planned on the deployed site.** There is no recommendation experience to evaluate. Add an occasion-based assistant with prewritten suggestions labeled “Simulated AI,” then consider a model only after testing whether users find the suggestions useful.
3. **The preview and fulfillment need validation.** The digital image does not guarantee actual thread color, text size, or stitch feasibility, and testing has not verified supplier delivery or human review. Validate an embroidery sample and confirm the request-storage/review workflow before presenting it as a real ordering service.

## Repository and local source

**Important:** The source in this workspace is the earlier **ND Polo Studio** implementation, not the React implementation deployed by Replit. A remote Git read on 2026-10-19 returned no branches. Export/sync the actual Replit source to the public repository before submitting; a live site plus an empty or different-source repository does not complete the repository deliverable.

To run the earlier local prototype, use Node.js 20 or later:

```sh
npm start
```

Open `http://localhost:3000`. No API key or database is required. This version uses an 18-character text limit and a local receipt, whereas the deployed site uses 24 characters and a contact/request form.

Its previously completed checks passed: **7 logic tests** (`npm test`) and **5 browser tests** (`npm run test:e2e`). These results apply only to the local implementation, not the current deployment. The `.replit` file configures the local Node server; preserve the deployed project's own configuration when exporting its source.

No secrets are needed by the local app. Keep actual deployment credentials and environment files out of the public repository; local environment files, dependencies, and generated reports are ignored.

## Rubric readiness

| Category | Evidence and remaining work |
| --- | --- |
| Prototype Flow — 40 points | Published color/text controls and preview; confirmation checked with a simulated response. Add the font control and verify the actual submission path. |
| AI Role and Transparency — 15 points | Intended role and current absence documented accurately. Add a visible, clearly labeled simulated assistant to demonstrate the intended AI experience. |
| Three Test Cases — 20 points | Three distinct cases and observed outcomes above, with the test-response simulation disclosed. Rerun after deployment changes. |
| Known Limitations — 15 points | Three specific limitations with realistic next steps above. |
| Repository and README — 10 points | Required documentation supplied here. Upload matching Replit source and README to GitHub, then verify public access. |

## Focused changes to request in Replit

Paste this into the Replit project agent to finish the missing slice while preserving the deployed design:

> Keep the current polo designer and its single customization-to-submission flow. Add an embroidery font selector with Classic Serif, Modern Sans, Signature Script, and Varsity Block. Changing it must update the existing preview immediately. Preserve the 24-character limit, polo/thread colors, front/back views, and validation. Include the font in the request schema, submitted data, stored record if applicable, and success summary. Add an occasion selector (Everyday, Formal, Personal gift, Team/club) and a “Suggest a font” action. For this milestone, map occasions to prewritten font recommendations and explanations; clearly label it “Simulated AI — prewritten suggestions, no live model.” Add a “Use this font” action, and let users override it. Do not claim a real campus team receives or reviews requests unless that workflow exists; otherwise label submission as a prototype. Do not add accounts, payments, dashboards, or a model API. Test a normal design, a maximum-length design, and missing/invalid input. Update the README with actual results and limitations, then republish.

## Canvas submission

Submit the following **after the remaining source and feature work is complete**:

- **Public GitHub repository:** https://github.com/kuriofoolio/genai-practice — upload matching source and the updated README first.
- **Working prototype:** https://notre-dame-polo-designer.replit.app/
- **Documentation note:** “The README describes the first working slice and AI status. The three test cases are in ‘Three test results,’ and the current limitations are in ‘Known limitations.’”

Before submitting, open both links in a signed-out/private browser and confirm the repository contains the deployed source. No Canvas submission has been made by this review.
