# Registration and trial-class operations

## Current offer — pamphlet update, 20 September 2026

The public offer is **2 free trial classes, in person**, at **Mandakini Apartments, Alaknanda, 110019, Delhi**. Timings are agreed on WhatsApp; there is no fixed date or automatic confirmed booking. `src/data/trial-offer.json` is shared by the website and server. Rebuild/publish the website and restart `novaai-orientation` after changing it.

## Initial three-step registration — schema 6

All registration links and the printed `#register` QR destination open a full-screen dialog in the existing page. Older `#orientation` and `#contact` links open the same journey. The three screens collect interest (AI & Coding / School Computer Tuition / Help me choose), current class, then contact name, WhatsApp number and the existing parent/adult consent. University is available for AI and undecided enquiries; Other offers an optional qualification/year field for international students. The final screen defaults to two free in-person trial classes with a future-dates option.

Back preserves answers. Changing interest clears only an incompatible University selection. Closing, reloading or leaving clears the unfinished journey; answers are held only in React memory, with no draft storage or transmission. Contact details are sent only after consent and submission. Failure preserves answers for retry. Success confirms a saved enquiry and personal follow-up, not a booked appointment. WhatsApp remains a manual alternative throughout.

The initial guided submissions use schema version **6**, with `route` (`ai`, `tuition`, `other`), a server-generated `interest` label, `level`, optional `qualificationYear` (Other only), `contact`, `phone`, `attendance` and consent. They snapshot the trial offer, delivery mode and venue, storing two requested trial classes (or zero for future dates). Labels are shared in `src/data/enquiry-interests.json`; the endpoint remains `/api/orientation`.

The dashboard and both CSV exports show interest, class/qualification, contact and trial preference. Search includes qualification/year; existing route filters use the selected interest. Follow-up messages remain manual. Schemas 1–5 still work for older open forms and saved records. `src/data/orientation.json` is retained only for previous orientation requests, not as a public upcoming event.

Verification: `npm test`, `node scripts/test-registration.mjs`, `node scripts/test-admin.mjs` and (after building) `node scripts/test-analytics.mjs`. Server tests use temporary stores and credentials; analytics tests stub Google and submission requests.

The current syllabus PDF still contains the previous venue and does not include the free trial or free in-house tools offer. Publish a revised PDF when supplied; do not regenerate it from the obsolete HTML source.

## Required tuition course — schema 7

School Computer Tuition now follows **Interest → Class → Course → Contact**. AI & Coding and Help me choose retain three steps. Course cards include the board and subject code from the existing tuition catalogue, with combined IT/AI and IGCSE CS/ICT choices separated into individual subjects. IB Computer Science SL and HL are separate choices. Class-specific lists show relevant courses; selecting Other for the class exposes the complete catalogue without assigning an Indian class equivalent. Other course requires a course name.

`src/data/tuition-courses.json` supplies the frontend choices and server validation. Changing class clears a course only when it becomes incompatible. Switching to a non-tuition interest excludes all course details from the submission. Back preserves contact details and compatible selections.

Schema **7** requires `courseId` for tuition and `courseName` for the Other course option. The server validates class/course compatibility and creates the `course`, `board`, `subject` and `subjectCode` snapshot itself. These are visible in dashboard details/search, both CSV exports, and prepared manual WhatsApp replies. Schemas 1–6 remain accepted for already-open forms and historical records. No course details or custom course names enter Analytics.

## Current tuition journey — schema 8

The tuition flow is now **Interest → Class → Board → Contact**. The required board choices are shared in `src/data/tuition-boards.json`: CBSE, ICSE / ISC, State Board, Cambridge, IB, Other / School-specific and Not sure. All choices advance directly to contact; no course or subject question is shown. The chosen board is retained through Back and class changes and included only for tuition enquiries. The dashboard, CSV and manual WhatsApp reply show it. Schemas 1–7 remain supported for older open forms and records; existing course information is preserved.

## Company training enquiries — schema 9

**Training for my company** follows **Interest → Company → Contact**. "Request a quote" links open `#register-company`, which starts at the company step. It collects company name, team size, Online / At our office, what the team wants to learn, then name, work email, WhatsApp number and a company-specific consent. Switching between a company and a student interest clears the consent tick because the wording differs.

It posts to the same `/api/orientation` endpoint with `schemaVersion: "9"` and `route: "company"`. Records are saved with `enquiryType: "company"` and have no class, attendance, trial or venue fields. The dashboard has a company filter; details, search, both CSV exports and the prepared WhatsApp reply use the company details and never mention trial classes. The label, location choices and WhatsApp text are shared in `src/data/company-enquiry.json`. Keep the company route out of `enquiry-interests.json`: schemas 6–8 accept every route in that file as a student trial enquiry.

Deploy order: update the server files and restart `novaai-orientation` first, then publish the website. An older server rejects schema 9, so company enquiries would fail until it is restarted.

## Dashboard timeout / JSON error investigation — 24 September 2026

Nginx logged an upstream timeout for `/api/admin/registrations` at 10:02:06 UTC. Both saved registration files parsed successfully; no damaged JSON was found. At investigation time the service was active and unauthenticated loopback/HTTPS requests returned their expected 401 responses in under 50 ms. The cause of the transient upstream stall is not established by those logs.

The dashboard previously parsed every response as JSON before inspecting its status, so an HTML 504 page surfaced a JSON parser error. It now handles non-JSON errors, malformed/empty success responses, and expired sessions explicitly. Requests have a 15-second client deadline; failed refreshes retain the previous records and re-enable Refresh. The public form also handles invalid confirmation JSON and timeouts without showing parser errors or discarding answers. Tests reproduce HTML 504/502, malformed JSON, stalled requests and HTML 401 responses using an isolated service.

## Registration records

### Private dashboard

Open `https://academy.novaceptai.com/admin` and sign in with the separately supplied private login. The dashboard includes all existing and new registrations, search, route/status filters, full submitted details, CSV download, and private follow-up notes. Statuses are New, Contacted, Enrolled and Closed. The list refreshes every 30 seconds while the tab is visible and the details dialog is closed. Orientation counts count registrations requesting attendance, not individual attendees. WhatsApp buttons open a prepared message to the registered contact; they do not send messages automatically.

Records and CSV downloads require a server-validated login. HTTPS sessions use an HttpOnly, Secure, SameSite=Strict cookie, expire after 12 hours, and end on sign-out or service restart. Login attempts are rate-limited. No registration data is stored in browser localStorage. Follow-up status and notes are saved separately under `/var/lib/novaai-academy/registration-tracking`; original submissions are preserved. Back up both private directories.

The password is stored only as a salted scrypt hash in `/var/lib/novaai-academy/admin-credentials.json` (root:www-data, mode 0640). If that file is missing or invalid, login is disabled. To initialise or rotate access, run the following with fresh temporary output paths, then securely give the private login file to the academy owner and remove temporary files after handover:

```sh
umask 077
node scripts/create-admin-credentials.mjs /tmp/academy-admin-hash.json /tmp/academy-admin-login.txt
sudo install -o root -g www-data -m 0640 /tmp/academy-admin-hash.json /var/lib/novaai-academy/admin-credentials.json
sudo systemctl restart novaai-orientation.service
```

Do not put either credentials file in Git or the public webroot. Local tests can override `ADMIN_CREDENTIALS_FILE` and `TRACKING_DIR`; production uses the paths above. Login/record endpoints are under `/api/admin/`; Nginx proxies those and `/admin` to the same loopback service. There is no external WhatsApp API integration or dependency.

The loopback-only Node service accepts `POST /api/orientation` through Nginx. It validates fields, parent/adult consent, origin and request size, limits attempts, and saves each registration as a private JSON file in `/var/lib/novaai-academy/registrations`. The website confirms registration only after the file is saved. Listing and export endpoints are available only after dashboard login.

For local development, start `SITE_ORIGIN=http://localhost:5173 node server/orientation.mjs` with a writable `REGISTRATION_DIR`; Vite proxies `/api` to port 4180. Match SITE_ORIGIN exactly to the browser origin.

Export on the server over SSH:

```sh
sudo sh -c 'umask 077; /usr/local/bin/node /srv/novaai-academy/scripts/export-registrations.mjs > /var/lib/novaai-academy/orientation-registrations.csv'
```

Copy the CSV through your normal secure server access. Keep it out of the public webroot and Git. Each row includes a `confirmationWhatsApp` link with a prepared message. Open the link, review it, and send manually. The export does not send messages. Spreadsheet-leading formula characters are escaped in exported fields.

Requests to remove a registration or stop updates arrive through the academy’s WhatsApp number. Remove the matching private record and any exported copies; do not contact opted-out people. Limit access to records to the people organising the session. Registration records are not included in static website backups; include the private directory in the server’s protected backup process.

## Historical orientation templates (September 2026)

These templates describe the previous orientation. For current trial enquiries use the dashboard’s prepared WhatsApp message, review it, and send manually.

### Confirmation (also generated in each CSV row)

Hello [parent / student name], thank you for registering [student name] for NovaAI Academy’s parent and student orientation on Sunday, 20 September 2026. We’ll share the session time and venue address or Zoom link here. Regular class schedules are confirmed separately. Please reply with questions or if you would like to stop updates.

### Joining details — send after time and meeting link are confirmed

Hello [name], here are the details for NovaAI Academy’s orientation on Sunday, 20 September 2026:

Time: [confirmed time and time zone]
Joining link: [meeting link]

Parents and students are welcome. We’ll introduce the academy, discuss AI & Coding Programmes and School Computer Tuition, and answer questions. Please reply if you need help joining.

### Reminder — send to registered attendees

Hello [name], a reminder about today’s NovaAI Academy orientation at [time and time zone]. Join here: [meeting link]. We look forward to meeting you and hearing about your learning goals.

### After orientation — arrange individual visits

Hello [name], thank you for joining the orientation. If you’d like to discuss the next steps in person at Mandakini Enclave, Kalkaji, please reply with a suitable time. We’ll confirm your appointment and share the exact address privately. For school tuition, please also share your syllabus and the topics where you need help.

No message is sent automatically. Confirm time and meeting link before using the joining-details or reminder templates.

## Registration fields and compatibility

Version 2 records intake group, actual class/programme/year, optional board, attendance preference (In person / Online / Either), and attendee count including parents. CSV export includes these fields. Earlier records are retained; missing preferences are shown as unrecorded and must be confirmed when following up. The 30 places in each school age group describe first-intake capacity, not orientation room capacity or automatically allocated seats.

## Historical version 3 form

The version 3 form used `https://academy.novaceptai.com/#register`. Schema version 3 saved AI programme details or the full tuition enquiry with actual qualification/year, subject/code, exam year, school and topics. Class timings are agreed directly after registration; the form no longer asks for timing preferences. Historical timing values remain in saved records and CSV exports. Orientation is optional; “Not now” records have no event and their exported confirmation message does not invite them to an orientation. Older version 1/2 records remain readable. Both old form anchors redirect to this form.

## Deployment — three-step journey

Published 21 September 2026. The live static build references `index-COLNfUre.js` and `index-BuAq9xcm.css`; `novaai-orientation` was restarted with schema 6 support before the new HTML was published. Previous HTML and pre-change server/source files are backed up under `/var/backups/novaai-academy/registration-journey-20260921T080718Z`. Previous hashed assets remain available. No production registration records were created by verification or modified by deployment.

The required tuition course step was published as `tuition-course-20260921T082321Z`, with static assets `index-Bz9YOQLD.js` and `index-DOqixN2Q.css`. The prior HTML and source are backed up under `/var/backups/novaai-academy/tuition-course-20260921T082321Z`. The server now accepts schema 7 while preserving schemas 1–6. Validation used isolated registration stores; production verification creates no records.

Published the board step and JSON/timeout recovery as `board-dashboard-recovery-20260924T104204Z`; static assets are `index-C35HWnHq.js` and `index-BRKIS1x5.css`. Prior HTML and source are in `/var/backups/novaai-academy/board-dashboard-recovery-20260924T104204Z`. The service restart activates schema 8 and expires existing admin sessions. All 30 desktop/mobile tests and the isolated persistence, dashboard and analytics checks passed.
