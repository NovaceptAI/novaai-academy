import tuitionBoards from "../src/data/tuition-boards.json" with { type: "json" };
import tuitionCourses from "../src/data/tuition-courses.json" with { type: "json" };
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
const dir = await mkdtemp(path.join(tmpdir(), "academy-test-"));
const child = spawn(process.execPath, ["server/orientation.mjs"], {
  env: {
    ...process.env,
    PORT: "4189",
    REGISTRATION_DIR: dir,
    ADMIN_CREDENTIALS_FILE: path.join(dir, "unused-admin-credentials.json"),
    SITE_ORIGIN: "http://localhost:4173",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((resolve, reject) => {
    child.stdout.once("data", resolve);
    child.once("error", reject);
    child.once("exit", () => reject(new Error("Service exited")));
  });
  const valid = {
    schemaVersion: "2",
    intakeGroup: "Class 11–12",
    board: "CBSE",
    attendance: "In person",
    attendees: "2",
    student: "Test Student",
    level: "IGCSE Year 10",
    registrant: "Parent / guardian",
    contact: "Test Parent",
    phone: "+919650760614",
    interest: "Both / help me choose",
    questions: "=formula",
    consent: "yes",
  };
  const post = (data, origin = "http://localhost:4173") =>
    fetch("http://127.0.0.1:4189/api/orientation", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  assert.equal((await post(valid, "https://unrelated.example")).status, 403);
  assert.equal((await post({ ...valid, consent: "no" })).status, 400);
  assert.equal((await post({ ...valid, phone: "bad" })).status, 400);
  assert.equal((await post({ ...valid, student: "   " })).status, 400);
  assert.equal((await post({ ...valid, attendance: "invalid" })).status, 400);
  assert.equal((await post({ ...valid, attendees: "0" })).status, 400);
  const response = await post(valid);
  assert.equal(response.status, 201);
  const { reference } = await response.json();
  const saved = JSON.parse(
    await readFile(path.join(dir, `${reference}.json`), "utf8"),
  );
  assert.equal(saved.level, "IGCSE Year 10");
  assert.equal(saved.phone, valid.phone);
  assert.equal(saved.attendance, "In person");
  assert.equal(saved.intakeGroup, "Class 11–12");
  assert.equal(saved.board, "CBSE");
  assert.equal(saved.attendees, "2");
  for (const attendance of ["Online", "Either"]) {
    const response = await post({ ...valid, attendance });
    assert.equal(response.status, 201);
    const { reference } = await response.json();
    assert.equal(
      JSON.parse(await readFile(path.join(dir, `${reference}.json`), "utf8"))
        .attendance,
      attendance,
    );
  }
  const legacy = { ...valid };
  for (const key of [
    "schemaVersion",
    "attendance",
    "attendees",
    "intakeGroup",
    "board",
  ])
    delete legacy[key];
  assert.equal((await post(legacy)).status, 201);
  const csv = execFileSync(
    process.execPath,
    ["scripts/export-registrations.mjs"],
    { env: { ...process.env, REGISTRATION_DIR: dir }, encoding: "utf8" },
  );
  assert.ok(csv.includes("https://wa.me/919650760614?text="));
  assert.ok(csv.includes(String.fromCharCode(39) + "=formula"));
  assert.ok(csv.includes("20%20September%202026"));
  assert.equal((await readdir(dir)).length, 4);
  assert.equal(
    (await fetch("http://127.0.0.1:4189/api/orientation")).status,
    404,
  );
  let last;
  for (let i = 0; i < 7; i++) last = await post({ ...valid, consent: "no" });
  assert.equal(last.status, 429);
  const post3 = (data) =>
    fetch("http://127.0.0.1:4189/api/orientation", {
      method: "POST",
      headers: {
        Origin: "http://localhost:4173",
        "Content-Type": "application/json",
        "X-Real-IP": "v3-tests",
      },
      body: JSON.stringify(data),
    });
  const ai = {
    ...valid,
    schemaVersion: "3",
    route: "ai",
    programme: "AI Explorers",
    category: "Class 6",
    level: "Class 6",
    intakeGroup: "",
    experience: "No coding experience yet",
    attendance: "Not now",
    attendees: "",
  };
  assert.equal((await post3({ ...ai, programme: "" })).status, 400);
  assert.equal((await post3({ ...ai, consent: "no" })).status, 400);
  const savedAIResponse = await post3(ai);
  assert.equal(savedAIResponse.status, 201);
  const aiRef = (await savedAIResponse.json()).reference;
  const savedAI = JSON.parse(
    await readFile(path.join(dir, `${aiRef}.json`), "utf8"),
  );
  assert.equal(savedAI.event, null);
  assert.equal(savedAI.programme, "AI Explorers");
  assert.equal(savedAI.category, "Class 6");
  assert.equal(savedAI.level, "Class 6");
  assert.equal(savedAI.timing, "");
  const tuition = {
    ...ai,
    route: "tuition",
    interest: "School Computer Tuition",
    programme: "",
    level: "IB DP1 HL",
    board: "IB",
    subject: "Computer Science",
    subjectCode: "Not sure",
    examYear: "2028",
    school: "",
    questions: "Algorithms & recursion",
    attendance: "Online",
    attendees: "2",
  };
  assert.equal((await post3({ ...tuition, examYear: "20" })).status, 400);
  assert.equal((await post3({ ...tuition, board: 10 })).status, 400);
  const tuitionResponse = await post3(tuition);
  assert.equal(tuitionResponse.status, 201);
  const tuitionRef = (await tuitionResponse.json()).reference;
  const storedTuition = JSON.parse(
    await readFile(path.join(dir, `${tuitionRef}.json`), "utf8"),
  );
  assert.equal(storedTuition.level, "IB DP1 HL");
  assert.equal(storedTuition.subjectCode, "Not sure");
  assert.equal(storedTuition.timing, "");
  const allCsv = execFileSync(
    process.execPath,
    ["scripts/export-registrations.mjs"],
    { env: { ...process.env, REGISTRATION_DIR: dir }, encoding: "utf8" },
  );
  const aiLine = allCsv.split("\n").find((line) => line.includes(aiRef));
  assert.ok(aiLine.includes("registering%20your%20interest"));
  assert.ok(!aiLine.includes("20%20September"));
  assert.ok(allCsv.includes("IB DP1 HL"));
  const short = {
    schemaVersion: "4",
    contact: "First Contact",
    phone: "919999999999",
    level: "Class 6",
    attendance: "Yes — next orientation",
    consent: "yes",
  };
  const post4 = (body) =>
    fetch("http://127.0.0.1:4189/api/orientation", {
      method: "POST",
      headers: {
        Origin: "http://localhost:4173",
        "Content-Type": "application/json",
        "X-Real-IP": "v4-tests",
      },
      body: JSON.stringify(body),
    });
  for (const change of [
    { contact: " " },
    { level: "" },
    { level: "Class 5" },
    { phone: "bad" },
    { consent: "no" },
    { attendance: "Not now" },
  ])
    assert.equal((await post4({ ...short, ...change })).status, 400);
  for (const [level, attendance] of [
    ["Class 6", "Yes — next orientation"],
    ["University", "Tell me about future dates"],
    ["Other", "Yes — next orientation"],
  ]) {
    const response = await post4({
      ...short,
      level,
      attendance,
      student: "Ignored extra field",
    });
    assert.equal(response.status, 201);
    const ref = (await response.json()).reference;
    const saved = JSON.parse(
      await readFile(path.join(dir, `${ref}.json`), "utf8"),
    );
    assert.equal(saved.contact, short.contact);
    assert.equal(saved.level, level);
    assert.equal(saved.attendance, attendance);
    assert.equal(saved.schemaVersion, 4);
    assert.equal(saved.student, undefined);
    assert.equal(saved.programme, undefined);
    if (attendance === "Tell me about future dates") {
      assert.equal(saved.event, null);
      assert.equal(saved.orientationAt, null);
    } else {
      assert.equal(saved.orientationAt, "2026-09-20T11:00:00+05:30");
      assert.equal(saved.orientationLocation, "Mandakini Enclave, Kalkaji");
    }
  }
  const shortCsv = execFileSync(
    process.execPath,
    ["scripts/export-registrations.mjs"],
    {
      env: { ...process.env, REGISTRATION_DIR: dir },
      encoding: "utf8",
    },
  );
  assert.ok(shortCsv.includes("future%20orientation%20dates"));
  assert.ok(!shortCsv.includes("undefined"));
  const post5 = (body) =>
    fetch("http://127.0.0.1:4189/api/orientation", {
      method: "POST",
      headers: {
        Origin: "http://localhost:4173",
        "Content-Type": "application/json",
        "X-Real-IP": "trial-tests",
      },
      body: JSON.stringify(body),
    });
  const trial = {
    ...short,
    schemaVersion: "5",
    attendance: "Yes — 2 free in-person classes",
  };
  for (const invalid of [
    { consent: "no" },
    { contact: " " },
    { phone: "bad" },
    { level: "Class 5" },
    { attendance: "Yes — next orientation" },
  ])
    assert.equal((await post5({ ...trial, ...invalid })).status, 400);
  for (const attendance of [trial.attendance, "Tell me about future dates"]) {
    const response = await post5({
      ...trial,
      attendance,
      trialClasses: 99,
      venue: "Untrusted client venue",
    });
    assert.equal(response.status, 201);
    const ref = (await response.json()).reference;
    const saved = JSON.parse(
      await readFile(path.join(dir, `${ref}.json`), "utf8"),
    );
    assert.equal(saved.schemaVersion, 5);
    assert.equal(saved.enquiryType, "trial");
    assert.equal(saved.offer, "2 free trial classes");
    assert.equal(saved.trialClasses, attendance === trial.attendance ? 2 : 0);
    assert.equal(saved.venue, "Mandakini Apartments, Alaknanda, 110019, Delhi");
    assert.equal(saved.deliveryMode, "In person");
    assert.equal(saved.event, null);
    assert.equal(saved.orientationAt, undefined);
    assert.ok(saved.consent.includes("trial-class"));
  }
  const trialCsv = execFileSync(
    process.execPath,
    ["scripts/export-registrations.mjs"],
    {
      env: { ...process.env, REGISTRATION_DIR: dir },
      encoding: "utf8",
    },
  );
  assert.ok(trialCsv.includes("2%20free%20in-person%20trial%20classes"));
  assert.ok(
    trialCsv.includes(
      "future%20dates%20for%20the%20free%20in-person%20trial%20classes",
    ),
  );
  let guidedCase = 0;
  const post6 = (body) =>
    fetch("http://127.0.0.1:4189/api/orientation", {
      method: "POST",
      headers: {
        Origin: "http://localhost:4173",
        "Content-Type": "application/json",
        "X-Real-IP": `guided-tests-${guidedCase++}`,
      },
      body: JSON.stringify(body),
    });
  const guided = {
    ...trial,
    schemaVersion: "6",
    route: "ai",
    qualificationYear: "",
  };
  for (const invalid of [
    { route: "invalid" },
    { route: { toString: "bad" } },
    { route: "tuition", level: "University" },
    { qualificationYear: 10 },
    { qualificationYear: "x".repeat(151) },
    { qualificationYear: "bad\u0000value" },
    { consent: "no" },
  ])
    assert.equal((await post6({ ...guided, ...invalid })).status, 400);
  for (const route of ["ai", "tuition", "other"]) {
    for (const level of [
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "Class 10",
      "Class 11",
      "Class 12",
      ...(route === "tuition" ? [] : ["University"]),
      "Other",
    ]) {
      const response = await post6({
        ...guided,
        route,
        level,
        qualificationYear: "IB DP1 — HL",
        attendance:
          level === "Other" ? "Tell me about future dates" : guided.attendance,
      });
      assert.equal(response.status, 201);
      const ref = (await response.json()).reference;
      const saved = JSON.parse(
        await readFile(path.join(dir, `${ref}.json`), "utf8"),
      );
      assert.equal(saved.schemaVersion, 6);
      assert.equal(saved.route, route);
      assert.equal(
        saved.interest,
        {
          ai: "AI & Coding",
          tuition: "School Computer Tuition",
          other: "Help me choose",
        }[route],
      );
      assert.equal(
        saved.qualificationYear,
        level === "Other" ? "IB DP1 — HL" : "",
      );
      assert.equal(saved.trialClasses, level === "Other" ? 0 : 2);
    }
  }
  const withCourse = {
    ...guided,
    schemaVersion: "7",
    route: "tuition",
    level: "Class 9",
    courseId: "cbse-ai",
  };
  for (const invalid of [
    { courseId: undefined },
    { courseId: "" },
    { courseId: "unknown" },
    { courseId: {} },
    { courseId: "cbse-cs" },
    { courseId: "other" },
    { courseId: "other", courseName: "   " },
    { courseId: "other", courseName: 123 },
    { courseId: "other", courseName: "x".repeat(151) },
    { courseId: "other", courseName: "invalid\u0000course" },
    { level: "University" },
  ])
    assert.equal((await post6({ ...withCourse, ...invalid })).status, 400);
  for (const course of tuitionCourses) {
    for (const level of [course.levels[0], "Other"]) {
      const response = await post6({
        ...withCourse,
        courseId: course.id,
        courseName: "  School-specific computing  ",
        level,
        board: "Fake board",
        subject: "Fake subject",
        subjectCode: "999",
        course: "Fake course",
      });
      assert.equal(response.status, 201);
      const ref = (await response.json()).reference;
      const saved = JSON.parse(
        await readFile(path.join(dir, `${ref}.json`), "utf8"),
      );
      assert.equal(saved.schemaVersion, 7);
      assert.equal(saved.courseId, course.id);
      assert.equal(
        saved.course,
        course.id === "other" ? "School-specific computing" : course.label,
      );
      assert.equal(saved.board, course.board);
      assert.equal(saved.subjectCode, course.subjectCode);
      assert.ok(!JSON.stringify(saved).includes("Fake"));
    }
  }
  for (const route of ["ai", "other"]) {
    const response = await post6({ ...withCourse, route });
    assert.equal(response.status, 201);
    const ref = (await response.json()).reference;
    const saved = JSON.parse(
      await readFile(path.join(dir, `${ref}.json`), "utf8"),
    );
    assert.equal(saved.course, undefined);
    assert.equal(saved.courseId, undefined);
  }
  const withBoard = {
    ...guided,
    schemaVersion: "8",
    route: "tuition",
    level: "Class 9",
  };
  for (const board of [undefined, "", {}, "Unknown", 12])
    assert.equal((await post6({ ...withBoard, board })).status, 400);
  for (const board of tuitionBoards) {
    const response = await post6({
      ...withBoard,
      board,
      courseId: "cbse-cs",
      course: "Ignored",
      subject: "Ignored",
    });
    assert.equal(response.status, 201);
    const ref = (await response.json()).reference;
    const saved = JSON.parse(
      await readFile(path.join(dir, `${ref}.json`), "utf8"),
    );
    assert.equal(saved.schemaVersion, 8);
    assert.equal(saved.board, board);
    assert.equal(saved.course, undefined);
    assert.equal(saved.courseId, undefined);
    assert.equal(saved.subject, undefined);
  }
  for (const route of ["ai", "other"]) {
    const response = await post6({ ...withBoard, route, board: "CBSE" });
    assert.equal(response.status, 201);
    const ref = (await response.json()).reference;
    const saved = JSON.parse(
      await readFile(path.join(dir, `${ref}.json`), "utf8"),
    );
    assert.equal(saved.board, undefined);
  }
  const company = {
    schemaVersion: "9",
    route: "company",
    company: "Example Company",
    teamSize: "12",
    trainingMode: "At our office",
    trainingGoals: "Prompts\nAutomating reports",
    contact: "Test Manager",
    email: "manager@example.com",
    phone: "919999999999",
    consent: "yes",
  };
  for (const invalid of [
    { route: "ai" },
    { company: " " },
    { company: "bad\u0000name" },
    { teamSize: "0" },
    { teamSize: 12 },
    { teamSize: "many" },
    { trainingMode: "Elsewhere" },
    { trainingGoals: "" },
    { trainingGoals: "x".repeat(1501) },
    { email: "not-an-email" },
    { email: undefined },
    { phone: "bad" },
    { consent: "no" },
  ])
    assert.equal((await post6({ ...company, ...invalid })).status, 400);
  // The company route must not be accepted as a student trial enquiry.
  assert.equal((await post6({ ...withBoard, route: "company" })).status, 400);
  const companyResponse = await post6({
    ...company,
    trialClasses: 2,
    level: "Class 6",
  });
  assert.equal(companyResponse.status, 201);
  const companyRef = (await companyResponse.json()).reference;
  const savedCompany = JSON.parse(
    await readFile(path.join(dir, `${companyRef}.json`), "utf8"),
  );
  assert.equal(savedCompany.schemaVersion, 9);
  assert.equal(savedCompany.enquiryType, "company");
  assert.equal(savedCompany.interest, "Training for my company");
  assert.equal(savedCompany.trainingGoals, company.trainingGoals);
  assert.equal(savedCompany.email, company.email);
  for (const key of ["trialClasses", "offer", "venue", "level", "attendance"])
    assert.equal(savedCompany[key], undefined);
  const guidedCsv = execFileSync(
    process.execPath,
    ["scripts/export-registrations.mjs"],
    { env: { ...process.env, REGISTRATION_DIR: dir }, encoding: "utf8" },
  );
  assert.ok(guidedCsv.includes("IB DP1 — HL"));
  assert.ok(guidedCsv.includes("CBSE Artificial Intelligence (843)"));
  assert.ok(guidedCsv.includes("School-specific computing"));
  assert.ok(guidedCsv.includes("CBSE%20Artificial%20Intelligence%20(843)"));
  assert.ok(guidedCsv.includes("Help me choose"));
  assert.ok(guidedCsv.includes("State Board"));
  assert.ok(guidedCsv.includes("manager@example.com"));
  assert.ok(guidedCsv.includes("AI%20training%20for%20Example%20Company"));
  assert.ok(!guidedCsv.includes("undefined"));
  console.log(
    "PASS: durable save, input validation, consent, origin checks, rate limit and no public listing.",
  );
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await exited;
  }
  await rm(dir, { recursive: true, force: true });
}
