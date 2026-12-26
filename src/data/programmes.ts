import { cohorts, siteConfig } from "./site-config";

export interface Programme {
  id: string;
  name: string;
  cohort: string;
  level: string;
  color: string;
  summary: string;
  duration: string;
  classes: number;
  sessionsPerWeek: number;
  sessionMinutes: number;
  teachingHours: number;
  schedule: string;
  prerequisites: string[];
  learningHighlights: string[];
  finalOutcome: string;
  readinessNote: string | null;
  modules: { title: string; description: string }[] | null;
  learningOutcomes: string[] | null;
  projectExamples: string[] | null;
  fee: number | null;
  reservationAmount: number | null;
}

export const syllabus = {
  path: "/downloads/NovaAI_Academy_Syllabus.pdf",
  filename: "NovaAI_Academy_Syllabus.pdf",
  pages: 17,
  heading: "See the complete learning journey.",
  description:
    "Explore the three-term learning journeys, projects, assessment and fees for AI Explorers (Class 6–8), AI Builders (Class 9–12) and AI Innovators (University), plus school exam support.",
  scopeNote:
    "This PDF covers the three student AI programmes. School computer tuition is matched separately to the student’s own syllabus. See registration below for the current venue and free trial details.",
  statusNote:
    "School AI programmes span 10 teaching months across three terms, with 15 students per batch. AI Innovators spans nine teaching months on a university calendar, with 12 students per batch. See the syllabus for fees and exam support. Final batch timings are confirmed before enrolment.",
};

// The supplied 17-page v2 PDF defines all three cohorts; the HTML is a legacy source.
const details = {
  explorers: {
    duration: "10 teaching months",
    classes: 80,
    sessionsPerWeek: 2,
    sessionMinutes: 75,
    teachingHours: 100,
    prerequisites: ["No prior coding required"],
    learningHighlights: [
      "Computational thinking, structured prompts and responsible AI use",
      "Data, machine learning and how generative AI works",
      "Train an image classifier and explain its limitations",
      "HTML/CSS and an AI feature in a working web page",
      "One major project, testing and a parent showcase",
    ],
    finalOutcome:
      "A live web project with a trained model or AI feature, a report explaining its limitations, and a demonstration for parents.",
    readinessNote: null,
  },
  builders: {
    duration: "10 teaching months",
    classes: 80,
    sessionsPerWeek: 2,
    sessionMinutes: 90,
    teachingHours: 120,
    prerequisites: ["No prior coding required"],
    learningHighlights: [
      "Computational thinking, Python and prompt engineering",
      "Interactive web tools and data dashboards",
      "Machine learning, model evaluation and generative AI",
      "Computer vision, text processing and API integration",
      "Eight projects collected in a public portfolio",
    ],
    finalOutcome:
      "A deployed capstone and a portfolio of eight projects with live links, short write-ups and documented limitations.",
    readinessNote:
      "No prior coding is required. A short readiness check sets the starting point.",
  },
  innovators: {
    duration: "9 teaching months",
    classes: 72,
    sessionsPerWeek: 2,
    sessionMinutes: 90,
    teachingHours: 108,
    prerequisites: ["Basic coding readiness required"],
    learningHighlights: [
      "Problem selection and Python engineering essentials",
      "Model APIs and structured outputs",
      "Evaluation and failure analysis",
      "Document retrieval and grounded answers",
      "Controlled workflows, deployment and eight portfolio projects",
    ],
    finalOutcome:
      "A deployed AI application and a public portfolio of eight projects, with evaluation results, documented limitations and a technical demonstration.",
    readinessNote:
      "A short diagnostic checks coding, functions, data structures and debugging. Students needing foundations complete a preparation pack before joining. The 36 teaching weeks follow university examinations and internships.",
  },
};

export const programmes: Programme[] = cohorts.map((c) => ({
  id: c.id,
  name: c.name,
  cohort: c.id,
  level: c.audience,
  color: c.color,
  summary: c.summary,
  schedule: siteConfig.schedule,
  ...details[c.id],
  modules: null,
  learningOutcomes: null,
  projectExamples: null,
  fee: c.monthlyFee,
  reservationAmount: null,
}));
