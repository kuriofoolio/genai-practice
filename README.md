# Notre Dame Polo Designer

A full-stack customization studio for University of Notre Dame students, alumni chapters, clubs, and international communities to personalize a Notre Dame polo—previewing polo color, thread color, interlocking ND chest embroidery, and country-inspired hem colors in real time—before sending a design request to the design team or starting a Shopify checkout.

- **Repository:** [kuriofoolio/genai-practice](https://github.com/kuriofoolio/genai-practice)
- **Live prototype:** [notre-dame-polo-designer.replit.app](https://notre-dame-polo-designer.replit.app/) *(Note: pushing to a GitHub branch does not automatically redeploy the published Replit URL; republish from Replit to update the live site.)*
- **Demo video (Google Drive):** [_Add your public/campus-viewable Google Drive video link here before submitting on Canvas._](https://drive.google.com/file/d/1EOxutzDDH4mApInbjSWHVal62kx1vWRG/view)
- **Purchasing & Shopify technical guide:** [`docs/purchasing.md`](docs/purchasing.md)

---

## 1. Final Product Requirements Document (PRD)

### Intended User and Problem Framing

- **Target users:** Notre Dame students, student clubs, alumni chapters, and international/cultural groups (for example, chapters in Nairobi, Houston, India, Rwanda, Armenia, or Kazakhstan) who want custom embroidered ND polos that reflect both Notre Dame identity and their home country or chapter.
- **Core problem:** Custom apparel buyers normally submit text instructions by email or form without seeing how their chapter or country name will look on a specific polo color, how the interlocking ND mark integrates into the letters, or how cultural accents pair with the fabric. That blind handoff causes back-and-forth proof revisions, mismatched expectations, and hesitation to order.
- **Product goal:** Provide an immediate, browser-based live preview on both front and back views so users can iterate on color, embroidery text, thread color, and flag-inspired hem colors themselves, see the **$35 per polo** price upfront, and either submit a design request or review a Shopify checkout handoff.

### Central User Flow (Input to Final Action)

1. **Choose a polo color:** Select from **12 polo colors** (White, Royal blue, Navy, Forest, Gold, Black, Red, Maroon, Sky blue, Purple, Charcoal, Cream). The canvas-recolored polo updates immediately on both front and back views. The **$35 per polo** price badge is visible at the top of the builder.
2. **Personalize left-chest embroidery:** Enter up to **24 characters** with a live character counter (`0 / 24`) and choose from **4 thread colors** (Heritage gold, White, Navy, Green).
   - **First-N ND mark rule:** Only the **first** typed `N` or `n` is rendered directly on the polo fabric as the transparent interlocking ND mark (for example, `INDIA` → `I[ND]IA`, `NAIROBI` → `[ND]AIROBI`, `ANN` → `A[ND]N`). Later `N`s stay standard letters, and empty text leaves the chest completely blank—no standalone chest logo is added.
   - **Country-inspired hem matching:** Entered text is matched against a curated catalog of **195 countries** (plus common city and spelling aliases such as Nairobi, Kigali, Zürich, Yerevan, Astana, and Almaty). Matching text applies that country's flag-inspired color palette to the decorative geometric hem on both front and back views; unrecognized text explicitly falls back to a neutral geometric hem.
3. **Inspect Front and Back views:** Toggle between Front and Back without losing any entered fields, colors, size, or quantity.
4. **Enter contact details:** Provide a required name, required valid email address, and optional design-team notes.
5. **Choose an exit path:**
   - **Send to the design team:** Validates required fields, persists a design-request record in PostgreSQL via `POST /api/design-requests`, and displays a request reference and design summary.
   - **Buy now (Shopify Storefront handoff):** Available for the **5 purchasable colors** (Black, Red, White, Gold, Maroon) across **7 sizes** (`S`–`XXXXL`), priced at **US$35.00** per polo with **50 units** initial tracked stock per color/size combination (35 variants, 1,750 polos total). Users pick size and quantity, inspect an editable order review, and click **Continue to Shopify** to create a real Shopify Storefront cart with all customization details attached as line attributes. Drafts are saved to browser `sessionStorage` so returning via the browser Back button restores the design.

### Implemented vs. Planned / Blocked Functionality

| Capability | Current status | Notes |
| --- | --- | --- |
| Live canvas polo recoloring (12 colors, front/back) | **Implemented** | Real-time client-side rendering in `polo-fabric.tsx` |
| Chest embroidery preview with 24-char limit & first-N ND mark rule | **Implemented** | Preserves exact entered text; replaces only first `N`/`n` visually |
| 195-country flag-inspired hem matching (with city aliases) | **Implemented** | Deterministic curated lookup in `country-patterns.ts`; neutral fallback when unmatched |
| Upfront **$35 per polo** pricing display | **Implemented** | Shown in builder header and immediately in the Buy now unit-price block |
| Design-request API + PostgreSQL persistence | **Implemented** | Express 5 + Zod validation + Drizzle ORM (`POST /api/design-requests`) |
| Shopify Storefront catalog lookup & checkout cart handoff | **Implemented (blocked for live payments)** | Real Storefront API cart creation works; Shopify currently displays *"This store can't accept payments right now"* until merchant claims the store and activates a payment provider |
| Live AI model / API inside the app | **Not implemented** | Zero live LLM calls; all country matching and rendering are deterministic rules |
| Font selector & Simulated AI font assistant in React app | **Not implemented in active React app** | Exists only in the preserved legacy HTML/JS prototype at repo root (`app.js`/`design.js`), not in `artifacts/nd-polo-designer` |
| Automated email confirmations (Resend) | **Not implemented** | Resend integration is connected at the workspace level, but sender verification and app email dispatch are not built |
| Order status webhooks / fulfillment dashboard | **Not implemented** | Orders and payment state are managed in Shopify once activated |

### AI-Value Rationale (Where AI Helps vs. Where Deterministic Rules Win)

A core product lesson from building this tool is separating **deterministic brand/commerce logic** from **subjective styling assistance**:

- **Where AI should *not* be used:** Brand-mark placement (replacing only the first `N` with the ND mark), character limits (24 characters), server-owned pricing ($35), inventory checks, and curated flag-color palettes for 195 countries must remain deterministic. Probabilistic generation here creates unacceptable brand, cultural, and billing errors.
- **Where AI adds genuine value (planned next phase):**
  1. **Embroidery styling & readability guidance:** Recommending an embroidery font and flagging low thread-to-fabric contrast or dense stitch layouts based on the user's occasion (formal alumni dinner, club event, casual gift) and character length.
  2. **Unrecognized place/chapter disambiguation:** Helping users whose chapter name, regional dialect, or nickname is not in the 195-country alias table choose an appropriate hem palette—always with user confirmation rather than silent guessing.
- **Why validate with rules first:** Before paying for live LLM latency and API cost, an occasion-based assistant should be tested as a clearly labeled rule-based/simulated assistant so user utility can be measured honestly.

### Evidence-Based Product Decisions & Prioritized Next Steps

1. **Expanded country hem coverage from 24 → 100 → 195 countries** after direct testing revealed missing countries (Rwanda, Burundi, Switzerland, Armenia, Kazakhstan) that left international chapters with only a neutral hem.
2. **Changed ND mark substitution from every `N` to first-`N` only** after multi-`N` names (such as `ANN` or `NANN`) became visually cluttered when every `N` turned into a logo.
3. **Surfaced the $35 price upfront** in the main builder header and pre-size Buy now summary because hiding the unit price behind size selection created avoidable friction.
4. **Separated 5 stocked "Buy now" colors from 12 preview/request colors** to keep initial inventory manageable (35 variants × 50 units) while still allowing custom design requests in all 12 colors.
5. **Fixed browser-Back pending-state lock and invalid-quantity subtotal bugs** caught during end-to-end browser verification of the Shopify handoff.

**Prioritized next steps:**
1. Complete merchant Shopify store claim, payment provider activation, shipping/tax setup, and Notre Dame merchandise licensing review before accepting real payments.
2. Port the multi-font selector and clearly labeled **Simulated AI font assistant** from the legacy prototype into the React app and run user testing on whether font recommendations improve confidence.
3. Verify a Resend sender domain and implement customer design-copy confirmation emails (with a summary of embroidery text, color, and hem palette).
4. Order a physical embroidery sample across dark and light polo fabrics to validate digital-to-stitch fidelity for the interlocking ND mark at 24 characters.

---

## 2. Evidence, Evaluation, and What Remains Uncertain

### Automated Checks Executed on This Branch

| Check | Command | Actual Result |
| --- | --- | --- |
| Active React & API unit tests | `node --test artifacts/nd-polo-designer/src/lib/embroidery-letters.test.ts artifacts/nd-polo-designer/src/lib/country-patterns.test.ts artifacts/nd-polo-designer/src/lib/polo-draft.test.ts artifacts/api-server/src/lib/polo-commerce-validation.test.ts` | **15 passed, 0 failed** |
| Workspace TypeScript check | `pnpm run typecheck` | **Passed** across shared libs, web app, API server, mockup sandbox, and scripts |
| Frontend production build | `PORT=25719 BASE_PATH=/ pnpm --filter @workspace/nd-polo-designer run build` | **Passed** (retains existing nonfatal tooltip sourcemap warning) |
| API server bundle build | `pnpm --filter @workspace/api-server run build` | **Passed** |
| Legacy prototype logic tests | `node --test tests/design.test.js` | **7 passed, 0 failed** (covers legacy root `design.js` only, not the React app) |
| Playwright browser/live suites | `playwright.config.js` / `playwright.live.config.js` | **Preserved unchanged; not run on this branch** |

### What Tests and Feedback Revealed → Decisions Taken

| Evidence / Feedback Source | What It Revealed | Decision & Change Implemented |
| --- | --- | --- |
| User testing with Rwanda, Burundi, Switzerland, Armenia, and Kazakhstan | Earlier 24- and 100-country lists missed many international ND communities, causing unexpected neutral hems. | Expanded `country-patterns.ts` to **195 countries** with city/spelling aliases and added automated tests verifying every alias maps uniquely to its own country without substring false positives (e.g., `UKULELE` ≠ UK, `MALIBU` ≠ Mali, `SOUTH SUDAN` beats `SUDAN`). |
| Visual review of multi-`N` names | Replacing every `N` with the ND mark made names like `ANN` and `NANN` hard to read. | Added `embroidery-letters.ts` so only the first `N`/`n` renders as the ND mark; updated preview, order review, Shopify cart attributes, and added dedicated unit tests. |
| Earlier browser verification of Shopify checkout handoff | Returning via the browser Back button left the UI locked in a pending state, and typing an invalid quantity briefly left a stale subtotal visible. | Added `pageshow` state recovery, strict quantity validation (`1`–`50` whole integers bounded by stock), and verified `polo-draft.test.ts` + `polo-commerce-validation.test.ts` reject tampered variants, prices, quantities, and non-Shopify URLs. |
| Live Shopify Storefront API test | Real cart creation succeeds and returns an HTTPS Shopify checkout URL, but Shopify blocks payment entry with *"This store can't accept payments right now."* | Kept `SHOPIFY_CHECKOUT_MODE=preview` with explicit UI disclosure so testers do not enter real card details or mistake cart creation for a completed order. |
| Pricing usability feedback | Users had to scroll to Buy now and select a size before seeing the $35 price. | Added a `$35 per polo` badge to the main builder header and displayed `$35.00` immediately in Buy now before size selection. |
| Instructor checkpoint & final feedback | Documentation lagged behind the app (listing 24 countries instead of 195), omitted PRD/ethics/AI-disclosure sections, and lacked sample evaluation steps. | Synchronized all current Replit source changes to a new branch (`final-submission-updates`) and finalized this README with PRD, evidence analysis, ethics write-up, AI disclosure, and sample test instructions. |

### What Remains Uncertain

- **Physical stitch fidelity:** Digital canvas previews do not prove that 24-character embroidery with the interlocking ND mark will stitch cleanly on pique knit fabric at left-chest scale; a physical sample is required.
- **End-to-end payment completion:** Because the Shopify store has not been claimed and payment-activated by the merchant, real payment authorization, tax/shipping calculation, and post-purchase notifications remain unverified.
- **Real user conversion & font demand:** We have not yet measured whether Notre Dame buyers prefer the fixed heritage serif or would convert at a higher rate with selectable fonts and an occasion-based styling assistant.
- **Design-team operational SLA:** Persisting a row to `design_requests` confirms database storage, not that a staffed team reviews or replies to submissions.

---

## 3. Implementation, Course Concepts, Ethics, and Entrepreneurial Learning

### Development Reflection

Building Notre Dame Polo Designer progressed across three distinct stages: an initial standalone HTML/CSS/JS prototype (preserved at the repo root), a full-stack React 19 + Express 5 + PostgreSQL monorepo on Replit with canvas fabric recoloring and country-inspired hems, and a Shopify Storefront commerce integration.

- **What worked well:** Contract-first OpenAPI validation (`lib/api-spec/openapi.yaml` → generated Zod schemas and React Query hooks) kept frontend and backend types aligned; moving business rules into pure TypeScript modules (`country-patterns.ts`, `embroidery-letters.ts`, `polo-draft.ts`, `polo-commerce-validation.ts`) made them fast and reliable to test with `node --test`; and server-side Shopify price/stock validation prevented client-side price tampering.
- **What caused friction:** Maintaining two diverging implementations (the legacy root prototype and the active Replit React app) created confusion in earlier documentation, and synchronizing Replit changes to GitHub lagged behind live feature iterations. Separating technical completion (working Storefront cart API) from merchant operational readiness (claiming the Shopify store and activating payments) was another key lesson.

### Course Concepts Applied

- **Thin vertical slice & iterative scoping:** Started with a single working customization-to-request flow, then added country-inspired hems, refined the first-`N` logo rule, surfaced pricing, and added a separate Buy now path without breaking the original design-request workflow.
- **Human-in-the-loop & user control:** Users see every change immediately on front and back views, retain their inputs when toggling views or returning from checkout, see clear inline validation messages, and review an explicit order summary before leaving the app.
- **Deterministic vs. AI responsibility:** Resisted forcing an LLM into tasks (brand-mark placement, country flag palettes, pricing) where deterministic logic is faster, cheaper, and more trustworthy, while clearly defining where an AI styling assistant could add value next.
- **Honest capability boundaries:** Treated transparency—distinguishing working code, preview-mode checkout, and unimplemented features—as a core product quality requirement rather than an afterthought.

### Ethics and Responsible Design

- **No deceptive AI claims:** The app does not claim to use live AI. Country hem matching is explicitly described as curated alias matching, not nationality inference or machine learning.
- **No deceptive fulfillment or payment claims:** The Buy now panel discloses preview mode and states that creating a Shopify cart is not a payment or order confirmation; `docs/purchasing.md` explicitly warns that preview mode does not turn Shopify into a payment sandbox.
- **Intellectual property & trademark compliance:** Commercial sale of polos bearing the University of Notre Dame interlocking ND mark requires proper trademark licensing and merchant authorization before enabling live payments.
- **Respectful cultural representation:** Covering 195 countries ensures broad international inclusion rather than centering only a handful of regions. The UI explicitly clarifies that hems are *flag-inspired color palettes* rather than exact national flags, and never guesses a country from partial substrings.
- **Privacy & security hygiene:** Only minimal contact fields (name, email, optional notes) are requested. Drafts stay in browser `sessionStorage` with runtime schema validation, checkout redirects are restricted to verified HTTPS Shopify domains, and no credentials, database URLs, or API keys are committed to the repository.

### Entrepreneurial Learning

- **Operational readiness matters as much as code:** Shipping a working checkout integration is only half the business; store ownership, payment gateways, shipping zones, tax compliance, and brand licensing determine whether a product can actually collect revenue.
- **Managing SKU and inventory risk:** Supporting 12 colors for free design requests while stocking 5 core colors (Black, Red, White, Gold, Maroon) for immediate purchase balances customization appeal against working-capital risk.
- **Pricing transparency reduces drop-off:** Showing **$35 per polo** upfront sets expectations before users invest time customizing their shirt.
- **Listening to real usage:** Every high-impact refinement—expanding to 195 countries, limiting the ND mark to the first `N`, and surfacing the $35 price—came directly from trying realistic user inputs and acting on specific feedback.

---

## 4. AI-Use Disclosure

- **AI inside the product:** **None currently connected.** The active React app (`artifacts/nd-polo-designer`) and API (`artifacts/api-server`) make no calls to any LLM or generative AI API. Fabric recoloring, first-`N` ND mark substitution, and 195-country hem matching are 100% deterministic TypeScript rules.
- **AI used during development:** Replit Agent was used as an AI coding assistant during development to help implement React/TypeScript components, Express API routes, Shopify Storefront integration, unit tests, and documentation updates. The student defined the product concept, visual requirements (ND mark integration, country-inspired hems, color palette, $35 pricing, inventory allocation), evaluated previews and grading feedback, and directed all scope and repository decisions.

---

## 5. Sample Evaluation Walkthrough (2-Minute Test Guide)

Evaluators can verify the core flows with these exact sample inputs:

1. **Upfront price & color recoloring:** Open the app and confirm **$35 per polo** appears in the top-right of the **Build your polo** card. Click **Royal blue**, **Forest**, and **Maroon** and confirm the polo image recolors smoothly on both **Front** and **Back** views.
2. **First-`N` ND mark rule:**
   - Type `NAIROBI` → confirm the leading `N` renders as the interlocking ND logo on the left chest and the hem updates to **Kenya** flag-inspired colors (black, red, green, white) on both Front and Back.
   - Type `ANN` → confirm **only the first `N`** becomes the ND logo while the second `N` stays a normal letter (`A[ND]N`).
   - Clear the text field → confirm the chest becomes completely blank with no standalone ND logo.
3. **195-country coverage & safe fallback:**
   - Try `ARMENIA`, `KAZAKHSTAN`, `RWANDA`, `BURUNDI`, or `SWITZERLAND` → confirm the caption names the matched country and updates the hem colors.
   - Try `ND CLUB 2027` → confirm the caption explicitly reports **No country matched — neutral hem**.
   - Expand **Supported countries (195)** to inspect the full list.
4. **Validation & 24-character limit:**
   - Try pasting more than 24 characters → confirm input stops at `24 / 24`.
   - Leave name or email blank → confirm **Send to the design team** stays disabled and **Buy now** lists the missing fields.
5. **Buy now flow (purchasable vs. request-only colors):**
   - Select **Royal blue** → confirm Buy now states it is available for design requests only and lists the 5 purchasable colors.
   - Select **White** (or **Black**, **Red**, **Gold**, **Maroon**) → confirm **Each** shows **$35.00** immediately, pick size `L` and quantity `2`, confirm subtotal updates to **$70.00**, click **Review before Shopify**, and verify all customization details appear accurately with an **Edit** button to return.

---

## 6. Pitch Slide Summary (Ready for Slide Update)

- **User & Problem:** Notre Dame students, alumni chapters, and international communities ordering custom polos cannot preview how their chapter/country name, ND mark integration, and cultural accents will look before requesting a quote—causing slow revisions and ordering hesitation.
- **Solution:** A live Notre Dame Polo Designer ($35/polo) with 12 colors, front/back previews, automatic first-`N` ND logo embroidery, **195-country** flag-inspired hems, design-request submission, and a Shopify Storefront Buy now handoff.
- **AI Contribution & Discipline:** AI accelerated full-stack development (Replit Agent), while product logic deliberately keeps brand marks, 195-country palettes, and pricing deterministic—reserving future in-product AI for occasion-based font/readability advice validated first as a transparent simulated assistant.
- **Key Finding & Next Step:** Testing revealed missing international countries (expanded to 195), cluttered multi-`N` logos (fixed to first-`N` only), and a Shopify merchant payment-activation blocker. Next step: complete merchant payment setup and test a physical stitched sample.

---

## 7. Local Development & Repository Structure

### Active Source Structure

- `artifacts/nd-polo-designer/`: React 19, Vite 7, TypeScript, Tailwind CSS, React Query frontend.
  - `src/App.tsx`: Main studio layout, **$35 per polo** badge, customization controls, and design-request submission.
  - `src/components/polo-fabric.tsx`: Canvas fabric recoloring and flag-inspired geometric hem rendering.
  - `src/components/embroidery-text.tsx` & `src/lib/embroidery-letters.ts`: First-`N`-only ND mark rendering (+ `embroidery-letters.test.ts`).
  - `src/lib/country-patterns.ts`: 195-country curated alias lookup (+ `country-patterns.test.ts`).
  - `src/components/polo-purchase.tsx` & `src/lib/polo-draft.ts`: Shopify Buy now UI, review step, and `sessionStorage` draft safety (+ `polo-draft.test.ts`).
- `artifacts/api-server/`: Express 5 backend (`src/routes/design-requests.ts`, `src/routes/commerce.ts`, `src/lib/polo-commerce.ts`, `src/lib/polo-commerce-validation.ts` + tests).
- `lib/api-spec/`, `lib/api-client-react/`, `lib/api-zod/`, `lib/db/`: OpenAPI spec, generated TypeScript/Zod clients, and Drizzle PostgreSQL schema.
- `docs/purchasing.md`: Detailed Shopify catalog, inventory, checkout mode, and merchant setup documentation.
- `scripts/setup-polo-shopify.mjs` & `shopify-admin-api.mjs`: Merchant-only Shopify catalog initialization tooling (never run on server startup).

### Running Locally

Use **pnpm** and Node.js 24 (do not use `npm install` with the legacy root `package-lock.json`):

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm run typecheck

# Run all 15 active unit tests
node --test \
  artifacts/nd-polo-designer/src/lib/embroidery-letters.test.ts \
  artifacts/nd-polo-designer/src/lib/country-patterns.test.ts \
  artifacts/nd-polo-designer/src/lib/polo-draft.test.ts \
  artifacts/api-server/src/lib/polo-commerce-validation.test.ts

# Start frontend (requires PORT and BASE_PATH)
PORT=25719 BASE_PATH=/ pnpm --filter @workspace/nd-polo-designer run dev

# Start API server separately (requires DATABASE_URL configured privately)
PORT=3001 pnpm --filter @workspace/api-server run dev
```

### Preserved Legacy Material

Root files `app.js`, `design.js`, `index.html`, `server.js`, `styles.css`, `package-lock.json`, `tests/`, `playwright.config.js`, and `playwright.live.config.js` are preserved for historical continuity from the earlier standalone prototype. They are **not** the active React implementation in `artifacts/nd-polo-designer`.
