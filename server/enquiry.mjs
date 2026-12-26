import orientation from "../src/data/orientation.json" with { type: "json" };
import trialOffer from "../src/data/trial-offer.json" with { type: "json" };
import companyEnquiry from "../src/data/company-enquiry.json" with { type: "json" };
import interests from "../src/data/enquiry-interests.json" with { type: "json" };
import tuitionBoards from "../src/data/tuition-boards.json" with { type: "json" };
import tuitionCourses from "../src/data/tuition-courses.json" with { type: "json" };

const hasControlCharacters = (value, allowed = []) =>
  Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return (code < 32 || code === 127) && !allowed.includes(code);
  });

// Company training enquiries have no student, class or trial-class details.
export function validateCompanyEnquiry(body) {
  const clean = {};
  for (const [key, max] of Object.entries({
    company: 150,
    teamSize: 4,
    trainingMode: 40,
    trainingGoals: 1500,
    contact: 100,
    email: 254,
    phone: 16,
  })) {
    const value = body[key];
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > max ||
      // Only the free-text answer may contain tabs and line breaks.
      hasControlCharacters(value, key === "trainingGoals" ? [9, 10, 13] : [])
    )
      return null;
    clean[key] = value.trim();
  }
  if (
    body.route !== "company" ||
    body.consent !== "yes" ||
    !/^[1-9][0-9]{0,3}$/.test(clean.teamSize) ||
    !companyEnquiry.modes.includes(clean.trainingMode) ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean.email) ||
    !/^\+?[1-9][0-9]{9,14}$/.test(clean.phone)
  )
    return null;
  return {
    ...clean,
    schemaVersion: 9,
    route: "company",
    interest: companyEnquiry.label,
    enquiryType: "company",
    event: null,
    consent:
      "Company-training enquiry WhatsApp and email contact; notice v6, 2026-12-26",
  };
}

// The short first-contact form has its own schema. Do not require legacy
// admission details or manufacture a student name from the contact's name.
export function validateEnquiry(body) {
  const withBoard = body.schemaVersion === "8";
  const withCourse = body.schemaVersion === "7";
  const guided = withBoard || withCourse || body.schemaVersion === "6";
  const trial = guided || body.schemaVersion === "5";
  const clean = {};
  for (const [key, max] of Object.entries({
    contact: 100,
    phone: 16,
    level: 30,
    attendance: 40,
  })) {
    const value = body[key];
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > max ||
      Array.from(value).some((character) => character.charCodeAt(0) < 32)
    )
      return null;
    clean[key] = value.trim();
  }
  if (
    body.consent !== "yes" ||
    !/^\+?[1-9][0-9]{9,14}$/.test(clean.phone) ||
    ![
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "Class 10",
      "Class 11",
      "Class 12",
      "University",
      "Other",
    ].includes(clean.level) ||
    !(
      trial
        ? [trialOffer.selectedPreference, trialOffer.futurePreference]
        : ["Yes — next orientation", "Tell me about future dates"]
    ).includes(clean.attendance)
  )
    return null;
  if (guided) {
    if (
      typeof body.route !== "string" ||
      !Object.hasOwn(interests, body.route) ||
      (body.route === "tuition" && clean.level === "University")
    )
      return null;
    const qualification = body.qualificationYear ?? "";
    if (
      typeof qualification !== "string" ||
      qualification.length > 150 ||
      Array.from(qualification).some(
        (character) => character.charCodeAt(0) < 32,
      )
    )
      return null;
    clean.route = body.route;
    clean.qualificationYear =
      clean.level === "Other" ? qualification.trim() : "";
    if (withBoard && clean.route === "tuition") {
      if (typeof body.board !== "string" || !tuitionBoards.includes(body.board))
        return null;
      clean.board = body.board;
    }
    if (withCourse && clean.route === "tuition") {
      const course = tuitionCourses.find(
        (option) => option.id === body.courseId,
      );
      if (
        !course ||
        (clean.level !== "Other" && !course.levels.includes(clean.level))
      )
        return null;
      let courseName = course.label;
      if (course.id === "other") {
        if (
          typeof body.courseName !== "string" ||
          !body.courseName.trim() ||
          body.courseName.length > 150 ||
          Array.from(body.courseName).some(
            (character) =>
              character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
          )
        )
          return null;
        courseName = body.courseName.trim();
      }
      clean.courseId = course.id;
      clean.course = courseName;
      clean.board = course.board;
      clean.subject = course.id === "other" ? courseName : course.subject;
      clean.subjectCode = course.subjectCode;
    }
  }
  if (trial)
    return {
      ...clean,
      schemaVersion: withBoard ? 8 : withCourse ? 7 : guided ? 6 : 5,
      interest: guided ? interests[clean.route] : "Learning enquiry",
      enquiryType: "trial",
      offer: trialOffer.title,
      trialClasses:
        clean.attendance === trialOffer.selectedPreference
          ? trialOffer.classes
          : 0,
      deliveryMode: trialOffer.mode,
      venue: trialOffer.location,
      event: null,
      consent:
        "Learning-enquiry and optional trial-class WhatsApp contact; notice v5, 2026-09-20",
    };
  const next = clean.attendance === "Yes — next orientation";
  return {
    ...clean,
    schemaVersion: 4,
    interest: "Learning enquiry",
    event: next ? `${orientation.startsAt.slice(0, 10)}-orientation` : null,
    orientationAt: next ? orientation.startsAt : null,
    orientationLocation: next ? orientation.location : null,
    consent:
      "Learning-enquiry and optional orientation WhatsApp contact; notice v3, 2026-09-17",
  };
}
