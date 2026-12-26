const $ = (selector) => document.querySelector(selector);
let rows = [];
let selected = null;
let signedIn = false;
let loading = false;
const date = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(value)) + " IST"
    : "Not recorded";
const route = (row) =>
  row.route ||
  (row.interest === "School Computer Tuition"
    ? "tuition"
    : row.interest === "AI & Coding Programmes"
      ? "ai"
      : "other");
const isCompany = (row) => row.enquiryType === "company";
const routeName = (row) =>
  route(row) === "ai"
    ? "AI & Coding"
    : route(row) === "tuition"
      ? "School Computer Tuition"
      : row.interest || "Help me choose";
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function showLogin(message = "") {
  signedIn = false;
  rows = [];
  selected = null;
  $("#details-dialog").close();
  $("#detail-fields").replaceChildren();
  $("#detail-title").textContent = "";
  $("#detail-reference").textContent = "";
  $("#tracking-form").reset();
  $("#detail-whatsapp").removeAttribute("href");
  $("#records").replaceChildren();
  $("#stats").replaceChildren();
  $("#dashboard").hidden = true;
  $("#logout").hidden = true;
  $("#login-panel").hidden = false;
  $("#login-error").textContent = message;
}
async function api(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response;
  let data;
  try {
    response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      /* Proxy errors can be HTML or empty. */
    }
  } catch {
    throw new Error(
      controller.signal.aborted
        ? "The request timed out. Please try again."
        : "Could not reach the registration service. Please check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 401 && signedIn) {
    const message = "Your session has ended. Please sign in again.";
    showLogin(message);
    throw new Error(message);
  }
  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "Please sign in"
        : [408, 504].includes(response.status)
          ? "The request timed out. Please try again."
          : response.status >= 500
            ? "The registration service is temporarily unavailable. Please try again."
            : "The request could not be completed. Please try again.";
    throw new Error(typeof data?.error === "string" ? data.error : fallback);
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new Error(
      "The server returned an incomplete response. Please try again.",
    );
  return data;
}
function whatsapp(row) {
  const phone = String(row.phone || "").replace(/^\+/, "");
  if (!/^[1-9][0-9]{9,14}$/.test(phone)) return null;
  const message = isCompany(row)
    ? `Hello ${row.contact}, thank you for your NovaAI Academy enquiry about AI training for ${row.company}. I’m Novneet. I’ll share a quote for your team here. Please reply with questions or to stop updates.`
    : row.schemaVersion >= 5
      ? `Hello ${row.contact}, thank you for your NovaAI Academy enquiry${row.schemaVersion >= 6 ? ` about ${row.interest}${row.course || row.board ? ` — ${row.course || row.board}` : ""}` : ""} for ${row.qualificationYear || row.level}. I’m Novneet. ${row.trialClasses === 2 ? `I’ll confirm timings for your 2 free in-person trial classes at ${row.venue}.` : "I’ll share future dates for the free in-person trial classes."} Please reply with questions or to stop updates.`
      : row.schemaVersion === 4
        ? `Hello ${row.contact}, thank you for your enquiry about NovaAI Academy for ${row.level}. I’m Novneet. ${row.attendance === "Yes — next orientation" ? "I’ll confirm the orientation timing and address here." : "I’ll share future orientation dates here."} We can discuss the right class and next steps on WhatsApp. Please reply if you have questions or would like to stop updates.`
        : `Hello ${row.contact || row.student}, thank you for registering ${row.student} with NovaAI Academy. I’m Novneet. I’m getting in touch about your ${routeName(row)} enquiry${row.attendance && !["Not now", "Not specified"].includes(row.attendance) ? ` and your ${row.attendance.toLowerCase()} orientation preference` : ""}. We can discuss the right class and next steps here. Please reply if you have questions or would like to stop updates.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
function openDetails(row) {
  selected = row;
  $("#detail-title").textContent = row.student || row.contact;
  $("#detail-reference").textContent =
    `Registered ${date(row.registeredAt)} · Reference: ${row.reference}`;
  const fields = [
    ["Learning route", routeName(row)],
    ["Company", row.company],
    ["Team size", row.teamSize],
    ["Training location", row.trainingMode],
    ["What they want to learn", row.trainingGoals],
    ["Programme", row.programme],
    ["Course", row.course],
    ["Class / qualification / year", row.level],
    ["Other qualification / year", row.qualificationYear],
    ["Student category", row.category],
    ["Board", row.board],
    ["Subject", row.subject],
    ["Subject code", row.subjectCode],
    ["Exam year", row.examYear],
    ["School", row.school],
    ["Coding experience", row.experience],
    ["Tuition option", row.tuitionOption],
    [
      "Earlier intake selection",
      row.intakeGroup === "Not specified" ? "" : row.intakeGroup,
    ],
    ["Registering as", row.registrant],
    ["Contact name", row.contact],
    ["Email", row.email],
    ["Phone", row.phone],
    ["Topics / questions", row.questions],
    [
      row.schemaVersion >= 5
        ? "Trial class preference"
        : "Orientation preference",
      row.attendance,
    ],
    ["Trial offer", row.offer],
    [
      "Trial classes requested",
      row.schemaVersion >= 5 && !isCompany(row) ? String(row.trialClasses) : "",
    ],
    ["Delivery", row.deliveryMode],
    ["Venue", row.venue],
    ["Orientation date", row.orientationAt ? date(row.orientationAt) : ""],
    ["Orientation location", row.orientationLocation],
    ["Number attending", row.attendees],
    ["Earlier timing preference", row.timing],
    ["Contact consent", row.consent],
  ];
  $("#detail-fields").replaceChildren(
    ...fields
      .filter(([, value]) => value)
      .flatMap(([label, value]) => [
        element("dt", label),
        element("dd", value),
      ]),
  );
  const form = $("#tracking-form");
  form.elements.status.value = row.tracking.status;
  form.elements.notes.value = row.tracking.notes;
  $("#save-message").textContent = "";
  const link = whatsapp(row);
  $("#detail-whatsapp").hidden = !link;
  if (link) $("#detail-whatsapp").href = link;
  $("#details-dialog").showModal();
}
function render() {
  const counts = [
    ["Total registrations", rows.length],
    [
      "New enquiries",
      rows.filter((row) => row.tracking.status === "New").length,
    ],
    [
      "Trials / orientation requested",
      rows.filter(
        (row) =>
          (row.schemaVersion >= 5 && row.trialClasses === 2) ||
          ["Online", "In person", "Either", "Yes — next orientation"].includes(
            row.attendance,
          ),
      ).length,
    ],
    [
      "Enrolled",
      rows.filter((row) => row.tracking.status === "Enrolled").length,
    ],
  ];
  $("#stats").replaceChildren(
    ...counts.map(([label, count]) => {
      const card = element("div", undefined, "stat");
      card.append(element("strong", count), element("span", label));
      return card;
    }),
  );
  const search = $("#search").value.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (!$("#route").value || route(row) === $("#route").value) &&
      (!$("#status-filter").value ||
        row.tracking.status === $("#status-filter").value) &&
      [
        row.student,
        row.contact,
        row.phone,
        row.company,
        row.email,
        row.trainingGoals,
        row.level,
        row.qualificationYear,
        row.interest,
        row.course,
        row.subjectCode,
        row.board,
        row.subject,
        row.programme,
        row.reference,
        row.questions,
        row.tracking.notes,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(search),
      ),
  );
  $("#result-count").textContent =
    `Showing ${filtered.length} of ${rows.length} registrations`;
  $("#records").replaceChildren(
    ...filtered.map((row) => {
      const card = element("article", undefined, "record");
      const learner = element("div");
      const badge = element("span", row.tracking.status, "badge");
      badge.dataset.status = row.tracking.status;
      learner.append(
        badge,
        element("h2", row.student || row.contact),
        element(
          "p",
          [row.company, row.level, row.qualificationYear, row.board]
            .filter(Boolean)
            .join(" · "),
        ),
        element(
          "p",
          [routeName(row), row.course || row.programme || row.subject]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      const contact = element("div");
      contact.append(
        element("p", row.contact),
        element("p", row.phone),
        element(
          "p",
          isCompany(row)
            ? `Training: ${row.trainingMode} · Team size: ${row.teamSize}`
            : `${row.schemaVersion >= 5 ? "Trial classes" : "Orientation"}: ${row.attendance || "Not recorded"}`,
        ),
        element("p", date(row.registeredAt)),
      );
      const actions = element("div", undefined, "actions");
      const details = element("button", "View / follow up", "secondary");
      details.addEventListener("click", () => openDetails(row));
      actions.append(details);
      card.append(learner, contact, actions);
      return card;
    }),
  );
  if (!filtered.length)
    $("#records").append(
      element(
        "p",
        rows.length
          ? "No registrations match your filters."
          : "No registrations yet. New submissions will appear here automatically.",
        "empty",
      ),
    );
}
async function refresh() {
  if (loading) return;
  loading = true;
  $("#refresh").disabled = true;
  try {
    const data = await api("/api/admin/registrations");
    if (!Array.isArray(data.registrations))
      throw new Error(
        "The server returned an incomplete response. Please try again.",
      );
    rows = data.registrations;
    signedIn = true;
    $("#dashboard").hidden = false;
    $("#logout").hidden = false;
    $("#login-panel").hidden = true;
    $("#dashboard-error").textContent = "";
    $("#last-updated").textContent =
      `Updated ${date(new Date().toISOString())}`;
    render();
  } catch (error) {
    if (signedIn)
      $("#dashboard-error").textContent =
        error.message + " The list has not refreshed.";
    else if (error.message !== "Please sign in")
      $("#login-error").textContent = error.message;
  } finally {
    loading = false;
    $("#refresh").disabled = false;
  }
}
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  $("#login-error").textContent = "";
  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        username: form.elements.username.value,
        password: form.elements.password.value,
      }),
    });
    form.elements.password.value = "";
    await refresh();
  } catch (error) {
    $("#login-error").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
$("#logout").addEventListener("click", async () => {
  try {
    await api("/api/admin/logout", { method: "POST", body: "{}" });
    showLogin();
  } catch (error) {
    $("#dashboard-error").textContent = error.message;
  }
});
$("#refresh").addEventListener("click", refresh);
for (const name of ["search", "route", "status-filter"])
  $("#" + name).addEventListener("input", render);
$("#close-details").addEventListener("click", () =>
  $("#details-dialog").close(),
);
$("#tracking-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selected) return;
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  const reference = selected.reference;
  $("#save-message").textContent = "Saving…";
  try {
    const data = await api(`/api/admin/registrations/${reference}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: form.elements.status.value,
        notes: form.elements.notes.value,
      }),
    });
    const row = rows.find((row) => row.reference === reference);
    if (row) row.tracking = data.tracking;
    $("#save-message").dataset.error = "false";
    $("#save-message").textContent = "Follow-up saved.";
    render();
  } catch (error) {
    $("#save-message").dataset.error = "true";
    $("#save-message").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
setInterval(() => {
  if (signedIn && !document.hidden && !$("#details-dialog").open) refresh();
}, 30000);
refresh();
