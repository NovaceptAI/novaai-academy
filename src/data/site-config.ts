import trialOffer from "./trial-offer.json";

export const siteConfig = {
  name: "NovaAI Academy",
  wordmark: "NovaAI",
  submark: "Academy",
  parent: "NovaceptAI",
  parentUrl: "https://novaceptai.com/",
  url: "https://academy.novaceptai.com/",
  trialOffer,
  location: trialOffer.location,
  addressLocality: "Delhi",
  addressCountry: "IN",
  postalCode: "110019",
  shortLocation: "Mandakini Apartments, Alaknanda",
  toolsBenefit: "Every student gets our in-house AI tools for free.",
  // Use beside the company programme, which does not include this benefit.
  toolsBenefitScoped:
    "Student programmes: every student gets our in-house AI tools for free.",
  whatsapp: "919650760614",
  displayPhone: "9650760614",
  schedule: "Small evening batch",
  navigation: [
    { label: "Home", id: "home" },
    { label: "Cohorts", id: "cohorts" },
    { label: "How It Works", id: "how-it-works" },
    { label: "Projects", id: "projects" },
    { label: "About", id: "about" },
    { label: "Register", id: "register" },
  ],
  social: {
    title: "NovaAI Academy by NovaceptAI | AI for Students & Companies",
    description:
      "AI, coding and computer tuition for Class 6–12 and university in Alaknanda, Delhi, with 2 free trial classes. Practical AI training for companies.",
  },
  enquiry: {
    classes: [
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "Class 10",
      "Class 11",
      "Class 12",
      "University",
      "Other",
    ],
    categories: [
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "Class 10",
      "Class 11",
      "Class 12",
      "Undergraduate student",
      "Postgraduate student",
    ],
    experience: [
      "No coding experience yet",
      "A little experience",
      "Comfortable with the basics",
      "Already building projects",
    ],
  },
};
export const cohorts = [
  {
    id: "explorers",
    monthlyFee: 3000,
    intakeSeats: 30,
    batchSize: 15,
    topics: "AI Foundations · Coding · Computer Applications",
    outcome: "Explore AI. Build cool projects.",
    name: "AI Explorers",
    audience: "Class 6–8",
    tag: "Start with a question.",
    color: "lime",
    description:
      "Build strong AI foundations, learn safe and responsible usage, improve research skills and turn creative ideas into guided projects.",
    summary:
      "Understand AI, write better prompts, verify information, create responsibly and learn introductory website building.",
    skills: ["AI foundations", "Creative thinking", "Guided projects"],
  },
  {
    id: "builders",
    monthlyFee: 4000,
    intakeSeats: 30,
    batchSize: 15,
    topics: "Advanced AI Projects · Coding · Computer Science",
    outcome: "Build skills for university and beyond.",
    name: "AI Builders",
    audience: "Class 9–12",
    tag: "Turn “what if” into “it works”.",
    color: "cyan",
    description:
      "Move beyond basic AI tools into structured problem-solving, introductory coding, automation and portfolio-ready projects.",
    summary:
      "Develop structured prompting, research and data skills, then learn web foundations, AI-assisted coding, APIs and application testing.",
    skills: ["Introductory coding", "Automation", "Portfolio projects"],
  },
  {
    id: "innovators",
    monthlyFee: 5000,
    intakeSeats: 24,
    batchSize: 12,
    topics: "AI Engineering · Python · Deployment",
    outcome: "Build, evaluate and ship real AI applications.",
    name: "AI Innovators",
    audience: "University",
    tag: "Make your next big idea real.",
    color: "lilac",
    description:
      "Use AI, coding, APIs and automation to create functional applications, strengthen your portfolio and explore startup or research ideas.",
    summary:
      "Build with Python and model APIs, evaluate outputs, retrieve document evidence, create controlled workflows and deploy an application.",
    skills: ["Python & APIs", "Product thinking", "Capstone builds"],
  },
] as const;
export const stages = [
  {
    name: "Explore",
    text: "Understand the problem, possibilities and limitations.",
  },
  {
    name: "Question",
    text: "Develop critical thinking and verify AI-generated information.",
  },
  {
    name: "Create",
    text: "Turn ideas into structured experiments and outputs.",
  },
  {
    name: "Code",
    text: "Learn the technical building blocks appropriate to the cohort.",
  },
  { name: "Build", text: "Create a functional, demonstrable project." },
  { name: "Present", text: "Explain the thinking, process and final outcome." },
];
export const projects = [
  {
    name: "AI Research Assistant",
    type: "QUESTION → VERIFY",
    description:
      "Explore a topic, compare sources and keep the human in the loop.",
    kind: "research",
  },
  {
    name: "Personal Portfolio Website",
    type: "DESIGN → DEVELOP",
    description: "Give your ideas, experiments and projects a place to live.",
    kind: "portfolio",
  },
  {
    name: "Study Planning System",
    type: "PLAN → ORGANISE",
    description: "Turn a busy student week into a thoughtful, usable system.",
    kind: "planner",
  },
  {
    name: "Interactive Data Dashboard",
    type: "DATA → DISCOVERY",
    description: "Find the story in a dataset and make it understandable.",
    kind: "data",
  },
  {
    name: "Useful Student Automation",
    type: "CONNECT → AUTOMATE",
    description: "Connect everyday tasks into a workflow that saves effort.",
    kind: "automation",
  },
  {
    name: "AI-Powered Creative Campaign",
    type: "IMAGINE → CREATE",
    description:
      "Bring a concept to life with a clear message and responsible AI.",
    kind: "creative",
  },
];
