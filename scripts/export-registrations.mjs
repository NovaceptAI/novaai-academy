import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
const directory =
  process.env.REGISTRATION_DIR || "/var/lib/novaai-academy/registrations";
const cell = (value) =>
  `"${String(value ?? "")
    .replace(/^[=+@\-\t\r]/, "'$&")
    .replaceAll('"', '""')}"`;
const columns = [
  "registeredAt",
  "reference",
  "student",
  "level",
  "qualificationYear",
  "courseId",
  "course",
  "intakeGroup",
  "board",
  "attendance",
  "orientationAt",
  "orientationLocation",
  "enquiryType",
  "offer",
  "trialClasses",
  "deliveryMode",
  "venue",
  "attendees",
  "registrant",
  "contact",
  "phone",
  "interest",
  "questions",
  "route",
  "programme",
  "category",
  "experience",
  "tuitionOption",
  "subject",
  "subjectCode",
  "examYear",
  "school",
  "timing",
  "company",
  "teamSize",
  "trainingMode",
  "trainingGoals",
  "email",
  "consent",
  "confirmationWhatsApp",
];
console.log(columns.map(cell).join(","));
for (const file of (await readdir(directory))
  .filter((x) => /^[a-f0-9-]+\.json$/.test(x))
  .sort()) {
  const row = JSON.parse(await readFile(path.join(directory, file), "utf8"));
  const message =
    row.enquiryType === "company"
      ? `Hello ${row.contact}, thank you for your NovaAI Academy enquiry about AI training for ${row.company}. I’m Novneet. I’ll share a quote for your team here. Please reply with questions or to stop updates.`
      : row.schemaVersion >= 5
        ? `Hello ${row.contact}, thank you for your NovaAI Academy enquiry${row.schemaVersion >= 6 ? ` about ${row.interest}${row.course || row.board ? ` — ${row.course || row.board}` : ""}` : ""} for ${row.qualificationYear || row.level}. I’m Novneet. ${row.trialClasses === 2 ? `I’ll confirm timings for your 2 free in-person trial classes at ${row.venue}.` : "I’ll share future dates for the free in-person trial classes."} Please reply with questions or to stop updates.`
        : row.schemaVersion === 4
          ? `Hello ${row.contact}, thank you for your enquiry about NovaAI Academy for ${row.level}. ${row.attendance === "Yes — next orientation" ? "I’ll confirm the orientation timing and address here." : "I’ll share future orientation dates here."} Please reply with questions or to stop updates.`
          : row.attendance === "Not now"
            ? `Hello ${row.contact}, thank you for registering your interest in NovaAI Academy for ${row.student}. We’ll contact you about ${row.interest}. Course availability and enrolment will be confirmed separately. Reference: ${row.reference}. Please reply with questions or to stop updates.`
            : `Hello ${row.contact}, thank you for registering ${row.student} for NovaAI Academy’s first parent and student orientation on Sunday, 20 September 2026. Attendance preference: ${row.attendance || "Not recorded — please confirm"}. We’ll confirm your slot and share the time and venue address or Zoom link here. Course enrolment and regular class schedules will be confirmed separately. Reference: ${row.reference}. Please reply here if you have questions or would like to stop updates.`;
  row.confirmationWhatsApp = `https://wa.me/${row.phone.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
  console.log(columns.map((key) => cell(row[key])).join(","));
}
