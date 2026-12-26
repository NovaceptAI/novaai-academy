# NovaAI Academy

Official website for NovaAI Academy by NovaceptAI—practical, project-based AI education for students from Class 6 through university.

A responsive, single-page launch site for AI Explorers, AI Builders and AI Innovators. It includes an interactive learning orbit, cohort paths, a learning journey, expandable programmes, example project previews and one guided registration journey with manual WhatsApp follow-up.

## Stack and setup

React 19, TypeScript, Vite, plain responsive CSS, Lucide icons and locally hosted Inter/Space Grotesk fonts. The main site is static; registrations use a small Node service behind Nginx. There is no payment integration or student login. Node.js 22 LTS and npm are recommended. The lockfile is committed for reproducible installations.

```sh
npm ci
npm run dev
```

Vite prints the local address (normally http://localhost:5173). To use the verification port: `npm run dev -- --port 4173`.

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

## Content and structure

- `src/data/site-config.ts`: business identity, parent-company link, start date, contact details, cohorts, audience ranges, programme summaries, navigation, enquiry options and social metadata. `siteConfig.url` is the canonical address used by the metadata and structured data.
- `src/data/programmes.ts`: proposed formats, session counts and lengths, teaching hours, prerequisites, learning highlights, final outcomes, readiness note and syllabus download metadata. Monthly programme fees are ₹3,000 / ₹4,000 / ₹5,000, from the supplied syllabus and updated pamphlet; reservation amounts remain `null`. Detailed weekly content stays in the PDF, rather than being duplicated on the homepage.
- `docs/syllabus/syllabus.html`: legacy editable source for the earlier seven-page edition; it does not generate the current v2 syllabus.
- `public/downloads/NovaAI_Academy_Syllabus.pdf`: current 17-page download, byte-identical to `NovaAI_Academy_Syllabus.pdf` at the repository root and the supplied `public/NovaAI_Academy_Syllabus_v2 (2).pdf`. Earlier editions are retained in `docs/syllabus/archive/`.
- `src/components/`: reusable Header, Hero, Cohorts, Philosophy, Learning, Programmes, BuildLab, Confidence, About, FoundingCohort, Contact, Footer and shared brand/WhatsApp elements. The build lab renders with the page to keep direct registration anchors stable. Cohort IDs provide stable deep links and can support future programme routes.
- `src/styles.css`: visual system, responsive layouts, focus treatment and reduced-motion overrides.
- `src/data/company.ts`: the AI for Teams company programme (per-session prices, formats and notes). It is separate from the student cohorts so monthly fees, seats, trials and the free-tools benefit never apply to it.
- `src/data/structured-data.ts`: LocalBusiness / EducationalOrganization JSON-LD, using only facts shown on the page.
- `vite.config.ts`: build-time canonical link and SEO/social metadata sourced from the central configuration.
- `scripts/prerender.mjs`: runs at the end of `npm run build` and puts the page's full text into `dist/index.html`; the browser then hydrates it. Anything rendered on first load must be the same in Node and the browser: read the URL, date or window size in an effect.
- `public/robots.txt`, `public/sitemap.xml`: search engine files. Add new public pages to the sitemap.
- `public/favicon.svg`: academy monogram.
- `tests/`: browser interaction tests and visual/accessibility audit.

The full-screen journey at `#register` asks for interest, then class, then name/WhatsApp number and parent/adult consent. School Computer Tuition adds a required board step between class and contact. It saves through the existing registration service as schema 8, preserving older versions. Older `#orientation` and `#contact` links open the same dialog. `#register-company` opens it at the company step (Interest → Company → Contact, schema 9). Answers remain in memory until consent and submission; Back preserves them and Close clears them. Trial requests are enquiries, not confirmed appointments. Follow-up is manual.

## Browser verification

```sh
npx playwright install chromium
npm test
npm run audit:visual
```

The tests cover desktop and mobile navigation, all internal anchor targets, three cohort panels, learning interactions, form validation, message structure, all WhatsApp destinations, reduced motion and overflow at 320, 375, 390, 768, 1024 and 1440px. They also verify all interests/classes, University eligibility, international qualifications/numbers, Back/Close/QR entry, failed-save recovery and that the downloadable PDF has the correct MIME type and is byte-identical to the current canonical PDF. The isolated server/dashboard scripts cover schema compatibility, durable records and CSV export; the analytics script checks that only safe category/step events are recorded. After a build, `node scripts/test-prerender.mjs` checks the text and metadata search engines receive and that the browser reuses that markup. The audit checks WCAG A/AA rules with axe and saves full-page desktop/mobile screenshots to ignored `artifacts/`. Run the dev server on port 4173 before the visual audit; the test suite starts its own server if needed. Automated checks supplement visual review and do not guarantee accessibility in every assistive technology.

```sh
npm run format
npm run format:check
```

## Deployment assumptions

Run `npm ci && npm run build` and serve the contents of `dist/` with an HTTPS static host. The suggested deployment directory is `/var/www/novaai-academy`; no server configuration, DNS, publishing or infrastructure changes are performed by this repository. Serve `/assets/` with long-lived immutable caching and `index.html` with revalidation. If programme routes are added later, configure an SPA fallback or add static prerendered pages. Current navigation uses same-page anchors and needs no rewrite rules. Metadata is present in built HTML; page content is client rendered.

The intended future domain is `academy.novaceptai.com`. Confirm ownership and hosting before configuring it or adding canonical/absolute social-image URLs. The current git branch is `main`.

## Before enrolment opens

Confirm the proposed programme durations, final batch timings, fees, reservation policy and arrangements before enrolment. Privacy and Terms are visibly disabled with a source TODO pending legal review; enable them only after real policies are approved and published. Confirm the deployment host/domain and an approved social-sharing image if desired. All project cards are explicitly labelled example directions; no testimonials, enrolment statistics, certificates or guaranteed outcomes are claimed.

Server-specific deployment instructions and HTTP/HTTPS Nginx configurations are in [deploy/README.md](deploy/README.md).

## AI programmes and school tuition

The homepage offers two routes: **AI & Coding Programmes** and **School Computer Tuition**. `src/data/tuition.ts` holds school subject enquiry options. Both routes open `RegistrationJourney.tsx`, with three interest cards: AI & Coding, School Computer Tuition and Help me choose. Shared labels live in `src/data/enquiry-interests.json`.

The journey collects individual Class 6–12, University (AI/undecided only), or Other with optional actual qualification/year. The final screen collects contact name, WhatsApp number, consent and a preference for two free in-person trial classes or future dates. Tuition asks for the school board, with CBSE, ICSE / ISC, State Board, Cambridge, IB, Other / School-specific and Not sure choices. Course details are discussed over WhatsApp. `src/data/tuition-boards.json` is shared by the journey and server validation; the previous course catalogue is retained only for schema 7 compatibility. `Contact.tsx` contains the homepage invitation; it does not duplicate the form.

The download button is labelled **Download AI Programme Syllabus**. The supplied 17-page v2 PDF covers all three cohorts. AI Explorers (Class 6–8) and AI Builders (Class 9–12) have: 10 teaching months, 40 teaching weeks, 80 sessions, and respectively 100 and 120 live teaching hours. It includes three terms, the exam support block, 15-student batches, preparation, assessment, fees and terms. School computer tuition is matched separately to the student's syllabus. AI Innovators (University) has nine teaching months, 36 teaching weeks, 72 sessions of 90 minutes, 108 live hours, eight portfolio projects and 12-student batches. Its three terms follow university examinations and internships; a coding readiness check and preparation pack apply.

The uploaded PDF is published unchanged; no editable source for v2 was supplied. To publish a revised PDF, replace both `NovaAI_Academy_Syllabus.pdf` and `public/downloads/NovaAI_Academy_Syllabus.pdf` with the approved document, reconcile `src/data/programmes.ts` and the download page count, then run `npm run build`. Keep the stable download URL. The build copies the public PDF into `dist/downloads/`.

The older `docs/syllabus/syllabus.html` is retained for reference. `npm run syllabus:build` deliberately stops to prevent replacing v2 with the old curriculum. To render only an archival preview of that legacy source:

```sh
npm run syllabus:build -- --legacy-preview
```

The preview is written to `docs/syllabus/archive/legacy-html-preview.pdf`, never to the current download. Future edits to v2 require its editable source or an updated supplied PDF.

## Orientation registration

The current pamphlet offer is two free in-person trial classes at Mandakini Apartments, Alaknanda, 110019, Delhi, with timings confirmed on WhatsApp. All students get free access to the academy’s in-house AI tools. School intakes are 30 places each for Class 6–8 and Class 9–12, in batches of 15. University intake is 24 places, in batches of 12. These are intake capacities, not live remaining-seat counters. Trial requests are not confirmed appointments or paid enrolment. `src/data/trial-offer.json` configures the offer and venue; `src/data/site-config.ts` contains cohort fees and capacities. The dashboard preserves older orientation records and handles new guided trial enquiries as schema 8. See [registration operations](docs/orientation-operations.md).

## Registration QR code

`public/downloads/NovaAI_Academy_Registration_QR.png` and `.svg` encode `https://academy.novaceptai.com/#register`. Use the SVG for print or the PNG for image editors; keep the white border and label it “Scan to register”. Generate with `scripts/generate-registration-qr.py` (Python package `qrcode[pil]`). The QR opens step 1 of the full-screen journey; it does not submit an enquiry.

## Pamphlet alignment — 20 September 2026

The website reflects the supplied pamphlet’s monthly fees, batch sizes, university intake, two free in-person trials, free in-house AI tools, Alaknanda venue, and owner-supplied role “Senior AI Engineer at Bounteous India”. The existing site design is preserved. The 17-page PDF’s monthly fees agree, but its previous venue and missing trial/tools offers require an updated supplied PDF; the published PDF remains unchanged.
