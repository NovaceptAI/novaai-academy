import { readFile, readdir, mkdir, writeFile, rename } from "node:fs/promises";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import path from "node:path";

const deriveKey = promisify(scrypt);
const statuses = ["New", "Contacted", "Enrolled", "Closed"];
const idPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const cookieName = "academy_admin";
const sessionDuration = 12 * 60 * 60 * 1000;
const csvCell = (value) =>
  `"${String(value ?? "")
    .replace(/^(\s*[=+@-]|[\t\r])/, "'$&")
    .replaceAll('"', '""')}"`;

export async function createAdminHandler({ directory, allowed }) {
  const credentialPath =
    process.env.ADMIN_CREDENTIALS_FILE ||
    "/var/lib/novaai-academy/admin-credentials.json";
  const trackingDirectory =
    process.env.TRACKING_DIR ||
    path.join(path.dirname(directory), "registration-tracking");
  let credentials;
  try {
    credentials = JSON.parse(await readFile(credentialPath, "utf8"));
    if (
      typeof credentials.username !== "string" ||
      !/^[a-f0-9]{32}$/.test(credentials.salt) ||
      !/^[a-f0-9]{128}$/.test(credentials.hash)
    )
      throw new Error("Invalid credentials");
  } catch (error) {
    credentials = null;
    if (error.code !== "ENOENT")
      console.error("Admin credentials unavailable; dashboard login disabled");
  }
  const sessions = new Map();
  const attempts = new Map();
  const secureCookie = allowed.startsWith("https:") ? "; Secure" : "";
  const cookie = (value, age) =>
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secureCookie}`;
  const files = new Map([
    ["/admin", ["index.html", "text/html; charset=utf-8"]],
    ["/admin/", ["index.html", "text/html; charset=utf-8"]],
    ["/admin/app.mjs", ["app.mjs", "text/javascript; charset=utf-8"]],
    ["/admin/style.css", ["style.css", "text/css; charset=utf-8"]],
  ]);
  async function readTracking(reference) {
    try {
      return JSON.parse(
        await readFile(
          path.join(trackingDirectory, `${reference}.json`),
          "utf8",
        ),
      );
    } catch (error) {
      if (error.code === "ENOENT")
        return { status: "New", notes: "", updatedAt: null };
      throw error;
    }
  }
  async function registrations() {
    const rows = [];
    for (const file of await readdir(directory)) {
      const reference = file.replace(/\.json$/, "");
      if (!file.endsWith(".json") || !idPattern.test(reference)) continue;
      const record = JSON.parse(
        await readFile(path.join(directory, file), "utf8"),
      );
      rows.push({
        ...record,
        reference,
        tracking: await readTracking(reference),
      });
    }
    return rows.sort((a, b) =>
      String(b.registeredAt).localeCompare(String(a.registeredAt)),
    );
  }
  async function jsonBody(req) {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      throw Object.assign(new Error("JSON required"), { status: 415 });
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw) > 8192)
        throw Object.assign(new Error("Request too large"), { status: 413 });
    }
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data))
        throw new Error();
      return data;
    } catch {
      throw Object.assign(new Error("Invalid JSON"), { status: 400 });
    }
  }
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    const reply = (status, body) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(body));
    };
    try {
      const url = new URL(req.url, allowed);
      if (req.method === "GET" && files.has(url.pathname)) {
        const [file, type] = files.get(url.pathname);
        res.writeHead(200, { "Content-Type": type });
        res.end(await readFile(new URL(`./admin/${file}`, import.meta.url)));
        return;
      }
      if (!["GET", "POST", "PATCH"].includes(req.method))
        return reply(405, { error: "Method not allowed" });
      if (req.method !== "GET" && req.headers.origin !== allowed)
        return reply(403, { error: "Origin not allowed" });
      const now = Date.now();
      for (const [key, expiry] of sessions)
        if (expiry < now) sessions.delete(key);
      const token = (req.headers.cookie || "")
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${cookieName}=`))
        ?.slice(cookieName.length + 1);
      if (url.pathname === "/api/admin/login" && req.method === "POST") {
        if (!credentials)
          return reply(503, { error: "Dashboard login is not configured yet" });
        for (const [key, value] of attempts)
          if (now - value.start > 600000) attempts.delete(key);
        const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
        const attempt = attempts.get(ip) || { start: now, count: 0 };
        if (attempt.count >= 10 || attempts.size > 10000) {
          res.setHeader("Retry-After", "600");
          return reply(429, {
            error: "Too many attempts. Please try again in 10 minutes.",
          });
        }
        attempt.count++;
        attempts.set(ip, attempt);
        const body = await jsonBody(req);
        if (
          typeof body.username !== "string" ||
          typeof body.password !== "string" ||
          body.password.length > 256
        )
          return reply(400, { error: "Enter your username and password" });
        const hash = await deriveKey(body.password, credentials.salt, 64);
        if (
          !timingSafeEqual(hash, Buffer.from(credentials.hash, "hex")) ||
          body.username !== credentials.username
        )
          return reply(401, { error: "Incorrect username or password" });
        attempts.delete(ip);
        if (sessions.size >= 1000)
          sessions.delete(sessions.keys().next().value);
        const session = randomBytes(32).toString("hex");
        sessions.set(session, now + sessionDuration);
        res.setHeader("Set-Cookie", cookie(session, sessionDuration / 1000));
        return reply(200, { ok: true });
      }
      if (!token || !sessions.has(token))
        return reply(401, { error: "Please sign in" });
      if (url.pathname === "/api/admin/logout" && req.method === "POST") {
        sessions.delete(token);
        res.setHeader("Set-Cookie", cookie("", 0));
        return reply(200, { ok: true });
      }
      if (url.pathname === "/api/admin/registrations" && req.method === "GET")
        return reply(200, { registrations: await registrations() });
      if (
        url.pathname === "/api/admin/registrations.csv" &&
        req.method === "GET"
      ) {
        const columns = [
          "registeredAt",
          "reference",
          "student",
          "level",
          "qualificationYear",
          "courseId",
          "course",
          "route",
          "programme",
          "board",
          "subject",
          "subjectCode",
          "examYear",
          "school",
          "category",
          "experience",
          "tuitionOption",
          "intakeGroup",
          "registrant",
          "contact",
          "phone",
          "interest",
          "questions",
          "attendance",
          "orientationAt",
          "orientationLocation",
          "enquiryType",
          "offer",
          "trialClasses",
          "deliveryMode",
          "venue",
          "attendees",
          "timing",
          "company",
          "teamSize",
          "trainingMode",
          "trainingGoals",
          "email",
          "consent",
          "status",
          "notes",
          "followedUpAt",
        ];
        const rows = (await registrations()).map((row) => ({
          ...row,
          status: row.tracking.status,
          notes: row.tracking.notes,
          followedUpAt: row.tracking.updatedAt,
        }));
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="novaai-registrations.csv"',
        });
        res.end(
          "\uFEFF" +
            [
              columns.map(csvCell).join(","),
              ...rows.map((row) =>
                columns.map((key) => csvCell(row[key])).join(","),
              ),
            ].join("\r\n"),
        );
        return;
      }
      const reference = url.pathname.slice("/api/admin/registrations/".length);
      if (
        req.method === "PATCH" &&
        url.pathname.startsWith("/api/admin/registrations/") &&
        idPattern.test(reference)
      ) {
        const body = await jsonBody(req);
        if (
          !statuses.includes(body.status) ||
          typeof body.notes !== "string" ||
          body.notes.length > 3000
        )
          return reply(400, {
            error:
              "Choose a valid status and keep notes under 3,000 characters",
          });
        try {
          await readFile(path.join(directory, `${reference}.json`));
        } catch (error) {
          if (error.code === "ENOENT")
            return reply(404, { error: "Registration not found" });
          throw error;
        }
        await mkdir(trackingDirectory, { recursive: true, mode: 0o700 });
        const tracking = {
          status: body.status,
          notes: body.notes.trim(),
          updatedAt: new Date().toISOString(),
        };
        const temp = path.join(
          trackingDirectory,
          `${reference}.${randomBytes(8).toString("hex")}.tmp`,
        );
        await writeFile(temp, JSON.stringify(tracking, null, 2), {
          mode: 0o600,
          flag: "wx",
        });
        await rename(temp, path.join(trackingDirectory, `${reference}.json`));
        return reply(200, { tracking });
      }
      return reply(404, { error: "Not found" });
    } catch (error) {
      if (!res.headersSent)
        reply(error.status || 500, {
          error: error.status
            ? error.message
            : "Unable to load or update registrations. Please try again.",
        });
      else res.end();
    }
  };
}
