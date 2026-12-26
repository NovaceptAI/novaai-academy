# Website analytics

GA4 Measurement ID: `G-91Y3L1FYEB`. This is a public identifier, not a credential.

Deployed 18 September 2026 after the owner disabled Enhanced measurement. The public Google tag configuration was checked before deployment. One live `page_view` request for this ID received HTTP 204 from Google; account reports were not directly accessed. Tests with the actual tag intercepted the four intended event payloads and found no tested personal fields, automatic outbound/form events or user-data hashes. The private dashboard was verified to make no Analytics requests.

`src/lib/analytics.ts` loads the Google tag once, only in production on the academy's HTTPS home page. The private dashboard, other paths, local development, automated browsers, Do Not Track and Global Privacy Control are excluded. `src/main.tsx` initializes it outside React StrictMode effects.

## Google Analytics setting required before launch

In **Admin → Data streams → Academy web stream**, turn **Enhanced measurement OFF**. The initial supplied tag enabled automatic outbound-link and form tracking. Prepared WhatsApp URLs contain registration details, so automatic link collection must remain disabled. The application supplies explicit events instead. This setting belongs to the Google account and cannot be changed using a Measurement ID alone.

## Events

| Event                   | Trigger                                           | Application-supplied event details                                                      |
| ----------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `page_view`             | One public page load                              | Fixed homepage URL/title                                                                |
| `enquiry_start`         | Each opening of the registration journey          | No visitor details                                                                      |
| `enquiry_step_complete` | First completion of each step in that journey     | `step` (1–3, or 1–4 for tuition), `interest` (`ai`, `tuition`, `other`, `company`) only |
| `generate_lead`         | Registration API has saved and confirmed a record | Fixed method `registration_form`; no learner details                                    |
| `whatsapp_click`        | Academy WhatsApp link clicked                     | Placement (`registration` / `general`)                                                  |
| `file_download`         | AI syllabus download clicked                      | Fixed PDF filename and extension                                                        |

The final contact step completes only after the server confirms saving: step 3 for AI/undecided, step 4 for tuition. Tuition step 3 records board selection using only the step number and `tuition` interest category. Going Back does not count the same stage twice for the same interest; switching interests starts that category’s stage counts. Closing and reopening starts a new journey. "Request a quote" links record company step 1 on opening because they skip the interest question. Company name, team size, email and training goals never enter Analytics. No class, qualification/year, board, selected course, custom course name, contact information or draft answers enter Analytics.

Clicks measure intent, not whether a WhatsApp message was sent or a download completed. Registration failures are not counted as leads. Names, contact numbers, qualification details, questions, school names, references and WhatsApp message URLs are never passed to the application's analytics events. Page locations omit all query strings and hashes; referrers retain only the origin. This intentionally omits arbitrary UTM campaign values as well. Referral domains remain available, but visits from a plain QR code or untagged WhatsApp link can appear as direct traffic.

Advertising storage, advertising user data and ad personalization are denied. Google Signals and advertising personalization signals are disabled. Standard GA4 analytics cookies are scoped to `academy.novaceptai.com`; this is not a cookieless integration. There is no advertising integration. Analytics failure or an ad blocker must not prevent a registration or link from working.

## Viewing reports

Open the Academy property in Google Analytics. **Reports → Realtime** is the initial check. Standard reports show users, sessions and acquisition sources after processing. Events show `generate_lead`, `whatsapp_click` and `file_download`. Mark `generate_lead` as a key event in GA4 to highlight saved registrations; no account access is available from the supplied tag alone. Use `enquiry_start` and `enquiry_step_complete` to compare starts and completions. In GA4, register `step` and `interest` as event-scoped custom dimensions if you want to break these down in reports; the only interest values sent are `ai`, `tuition`, `other` and `company`. Treat the private registration dashboard as the source of truth: visitors using privacy signals or blockers are intentionally not tracked, and GA4 does not backfill pre-installation traffic.

## Verification

Run `npm run build`, then `node scripts/test-analytics.mjs`. It serves the production build through isolated browser routes, stubs Google requests and registration submissions, and checks event counts, excluded personal values, private paths, privacy signals and blocked-tag behavior. Nothing is sent to Google or written to the registration store by this test.

Official references: [GA4 configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), [Google tag API](https://developers.google.com/tag-platform/gtagjs/reference), [Enhanced measurement](https://support.google.com/analytics/answer/9216061), [PII guidance](https://support.google.com/analytics/answer/6366371).
