export type LearningRoute = "ai" | "tuition";
export const learningRoutes = {
  ai: {
    name: "AI & Coding Programmes",
    enquiryLabel: "AI & Coding Programme",
    description:
      "Explore AI, learn to code and build projects you can explain—from Class 6 through university.",
  },
  tuition: {
    name: "School Computer Tuition",
    enquiryLabel: "School Computer Tuition",
    description:
      "Understand your school syllabus, practice programming and prepare for computer-subject exams with guided lessons matched to your class, board and subject.",
  },
};
export const tuition = {
  examSupport: {
    heading: "Exam Support Block",
    schedule: "February–March · Four sessions",
    description:
      "A syllabus gap check, focused concept revision, practical and project-file guidance, and past-paper practice for your CBSE, ICSE or ISC computer subject.",
    terms:
      "Included at no extra cost with annual AI programme enrolment. Available as a separate block for monthly students. Bring your school syllabus and past papers.",
  },
  availability:
    "Batches are formed by class, board and subject. Availability is confirmed after reviewing your syllabus.",
  boards: [
    "CBSE",
    "ICSE / CISCE",
    "ISC / CISCE",
    "Cambridge",
    "IB",
    "School-specific / other",
    "Not sure",
  ],
  options: [
    {
      id: "cbse-applications",
      label: "CBSE Computer Applications (165) — Class 9–10",
      board: "CBSE",
      subject: "Computer Applications",
      subjectCode: "165",
    },
    {
      id: "cbse-it-ai",
      label:
        "CBSE Information Technology (402) / Artificial Intelligence (417) — Class 9–10",
      board: "CBSE",
      subject: "",
    },
    {
      id: "cbse-cs",
      label: "CBSE Computer Science (083) — Class 11–12",
      board: "CBSE",
      subject: "Computer Science",
      subjectCode: "083",
    },
    {
      id: "cbse-ip",
      label: "CBSE Informatics Practices (065) — Class 11–12",
      board: "CBSE",
      subject: "Informatics Practices",
      subjectCode: "065",
    },
    {
      id: "cbse-ai-senior",
      label: "CBSE Artificial Intelligence (843) — Class 11–12",
      board: "CBSE",
      subject: "Artificial Intelligence",
      subjectCode: "843",
    },
    {
      id: "icse-applications",
      label: "ICSE Computer Applications (86) — Class 9–10",
      board: "ICSE / CISCE",
      subject: "Computer Applications",
      subjectCode: "86",
    },
    {
      id: "icse-robotics-ai",
      label:
        "ICSE / CISCE Robotics and Artificial Intelligence (66) — Class 9–10",
      board: "ICSE / CISCE",
      subject: "Robotics and Artificial Intelligence",
      subjectCode: "66",
    },
    {
      id: "isc-cs",
      label: "ISC Computer Science (868) — Class 11–12",
      board: "ISC / CISCE",
      subject: "Computer Science",
      subjectCode: "868",
    },
    {
      id: "isc-ai",
      label: "ISC / CISCE Artificial Intelligence (883) — Class 11–12",
      board: "ISC / CISCE",
      subject: "Artificial Intelligence",
      subjectCode: "883",
    },
    {
      id: "isc-robotics",
      label: "ISC / CISCE Robotics (884) — Class 11–12",
      board: "ISC / CISCE",
      subject: "Robotics",
      subjectCode: "884",
    },
    {
      id: "cambridge-igcse",
      label: "Cambridge IGCSE Computer Science (0478) / ICT (0417)",
      board: "Cambridge",
      subject: "",
    },
    {
      id: "cambridge-a-level",
      label: "Cambridge AS & A Level Computer Science (9618)",
      board: "Cambridge",
      subject: "Computer Science",
      subjectCode: "9618",
    },
    {
      id: "ib-cs",
      label: "IB Diploma Computer Science — SL / HL",
      board: "IB",
      subject: "Computer Science",
    },
    {
      id: "class-8",
      label:
        "Classes 6–8 Computer Foundations / Computational Thinking & AI — school-syllabus-based support",
      board: "School-specific / other",
      subject: "Computer Foundations",
    },
  ],
};
