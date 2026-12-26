// AI for Teams is sold per session, not as a monthly student cohort. It is kept
// apart from `cohorts` so student fees, seats, trials and benefits never apply.
export const companyProgramme = {
  id: "teams",
  name: "AI for Teams",
  audience: "Companies",
  tag: "Put AI to work.",
  color: "peach",
  description: "Practical AI training built around your team’s own work.",
  priceFrom: 25000,
  heading: "For companies: training built around your team’s work.",
  price: "From ₹25,000 for a half day",
  groupSize: "Up to 20 people",
  delivery: "Online or at your office",
  skills: ["AI at Work", "Automation", "AI for Developers"],
  formats: [
    {
      name: "Half day",
      length: "3 hours",
      price: 25000,
      description:
        "Everyday AI tools, good prompts, checking AI output, and using AI safely with company data.",
    },
    {
      name: "Full day",
      length: "6 hours",
      price: 45000,
      description:
        "The half-day topics plus hands-on practice on the team’s own tasks and simple automations.",
    },
    {
      name: "Two days",
      length: null,
      price: 80000,
      description:
        "For developers: Python, AI APIs, agents, testing and deployment.",
    },
  ],
  note: "Travel outside Delhi NCR and paid AI tool licences are extra.",
  cta: "Request a quote",
  enquiryHref: "#register-company",
};
