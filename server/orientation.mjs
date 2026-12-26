import http from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createAdminHandler } from "./admin.mjs";
import { validateCompanyEnquiry, validateEnquiry } from "./enquiry.mjs";

const directory =
  process.env.REGISTRATION_DIR || "/var/lib/novaai-academy/registrations";
await mkdir(directory, { recursive: true, mode: 0o700 });
const attempts = new Map();
const allowed = process.env.SITE_ORIGIN || "https://academy.novaceptai.com";
const admin = await createAdminHandler({ directory, allowed });
const server = http.createServer(async (req, res) => {
  if (
    req.url === "/admin" ||
    req.url.startsWith("/admin/") ||
    req.url.startsWith("/api/admin/")
  ) {
    await admin(req, res);
    return;
  }
  const reply = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  if (req.url !== "/api/orientation" || req.method !== "POST")
    return reply(404, { error: "Not found" });
  if (req.headers.origin !== allowed)
    return reply(403, { error: "Origin not allowed" });
  if (!req.headers["content-type"]?.startsWith("application/json"))
    return reply(415, { error: "JSON required" });
  const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, value] of attempts)
    if (now - value.start > 600000) attempts.delete(key);
  const attempt = attempts.get(ip) || { start: now, count: 0 };
  if (attempt.count >= 10 || attempts.size > 10000)
    return reply(429, { error: "Please try later" });
  attempt.count++;
  attempts.set(ip, attempt);
  let raw = "";
  try {
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw) > 8192) {
        reply(413, { error: "Too large" });
        req.destroy();
        return;
      }
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400, { error: "Invalid JSON" });
    }
    if (!body || typeof body !== "object")
      return reply(400, { error: "Invalid registration" });
    if (["4", "5", "6", "7", "8", "9"].includes(body.schemaVersion)) {
      const enquiry =
        body.schemaVersion === "9"
          ? validateCompanyEnquiry(body)
          : validateEnquiry(body);
      if (!enquiry) return reply(400, { error: "Invalid enquiry details" });
      const reference = randomUUID();
      await writeFile(
        path.join(directory, `${reference}.json`),
        JSON.stringify(
          { ...enquiry, reference, registeredAt: new Date().toISOString() },
          null,
          2,
        ),
        { flag: "wx", mode: 0o600 },
      );
      return reply(201, { reference });
    }
    const clean = {};
    for (const [key, max] of Object.entries({
      student: 100,
      level: 150,
      registrant: 40,
      contact: 100,
      phone: 16,
      interest: 60,
      questions: 1500,
    })) {
      const value = body[key];
      if (
        typeof value !== "string" ||
        value.length > max ||
        (key !== "questions" && !value.trim()) ||
        Array.from(value).some(
          (character) =>
            character.charCodeAt(0) < 32 &&
            ![9, 10, 13].includes(character.charCodeAt(0)),
        )
      )
        return reply(400, { error: "Invalid details" });
      clean[key] = value.trim();
    }
    if (
      body.consent !== "yes" ||
      !/^\+?[1-9][0-9]{9,14}$/.test(clean.phone) ||
      !["Parent / guardian", "Adult student (18+)"].includes(
        clean.registrant,
      ) ||
      ![
        "AI & Coding Programmes",
        "School Computer Tuition",
        "Both / help me choose",
      ].includes(clean.interest)
    )
      return reply(400, { error: "Invalid details" });
    const version3 = body.schemaVersion === "3";
    const version2 = body.schemaVersion === "2";
    if (version3) {
      for (const [key, max] of Object.entries({
        route: 10,
        programme: 100,
        experience: 100,
        category: 100,
        tuitionOption: 100,
        subject: 150,
        subjectCode: 60,
        examYear: 4,
        school: 150,
        timing: 200,
      })) {
        const value = body[key] ?? "";
        if (typeof value !== "string" || value.length > max)
          return reply(400, { error: "Invalid registration details" });
        clean[key] = value.trim();
      }
      if (!["ai", "tuition"].includes(clean.route))
        return reply(400, { error: "Choose a learning route" });
      if (
        clean.route === "ai" &&
        (![
          "AI Explorers",
          "AI Builders",
          "AI Innovators",
          "Help me choose",
        ].includes(clean.programme) ||
          !clean.category ||
          !clean.experience)
      )
        return reply(400, { error: "Complete programme details" });
      if (
        clean.route === "tuition" &&
        (typeof body.board !== "string" ||
          !body.board.trim() ||
          !clean.subject ||
          !/^\d{4}$/.test(clean.examYear) ||
          !clean.questions ||
          clean.registrant !== "Parent / guardian")
      )
        return reply(400, { error: "Complete school tuition details" });
      if (
        clean.route === "ai" &&
        clean.category.startsWith("Class") &&
        clean.registrant !== "Parent / guardian"
      )
        return reply(400, {
          error: "School registrations need a parent or guardian",
        });
    }
    for (const [key, max] of Object.entries({
      intakeGroup: 60,
      board: 100,
      attendance: 30,
      attendees: 2,
    })) {
      const value = body[key] ?? "";
      if (typeof value !== "string" || value.length > max)
        return reply(400, { error: "Invalid orientation details" });
      clean[key] = value.trim();
    }
    if (
      version2 &&
      (![
        "Class 8–10",
        "Class 11–12",
        "University / other / help me choose",
      ].includes(clean.intakeGroup) ||
        !["In person", "Online", "Either"].includes(clean.attendance) ||
        !/^(?:[1-9]|1[0-9]|20)$/.test(clean.attendees))
    )
      return reply(400, { error: "Choose your intake and attendance details" });
    if (
      version3 &&
      (!["Not now", "In person", "Online", "Either"].includes(
        clean.attendance,
      ) ||
        (clean.attendance !== "Not now" &&
          !/^(?:[1-9]|1[0-9]|20)$/.test(clean.attendees)))
    )
      return reply(400, { error: "Invalid orientation preference" });
    if (version3 && clean.attendance === "Not now") clean.attendees = "";
    if (!version2) {
      clean.attendance ||= "Not specified";
      clean.intakeGroup ||= "Not specified";
    }
    const reference = randomUUID();
    await writeFile(
      path.join(directory, `${reference}.json`),
      JSON.stringify(
        {
          ...clean,
          reference,
          event:
            version3 && clean.attendance === "Not now"
              ? null
              : "2026-09-20-orientation",
          schemaVersion: version3 ? 3 : version2 ? 2 : 1,
          registeredAt: new Date().toISOString(),
          consent: version3
            ? "Learning-enquiry and optional orientation WhatsApp contact; notice v3, 2026-09-17"
            : "Orientation and learning-enquiry WhatsApp contact; notice v2, 2026-09-17",
        },
        null,
        2,
      ),
      { flag: "wx", mode: 0o600 },
    );
    reply(201, { reference });
  } catch {
    reply(500, { error: "Unable to save registration" });
  }
});
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(Number(process.env.PORT || 4180), "127.0.0.1", () =>
  console.log("Orientation registration service ready"),
);
