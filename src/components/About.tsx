import { ArrowUpRight, Eye, ShieldCheck, Sprout, Users } from "lucide-react";
import { siteConfig } from "../data/site-config";
import { instructor } from "../data/instructor";
import { SectionLabel } from "./Shared";
const confidence = [
  {
    icon: ShieldCheck,
    title: "Responsible AI",
    text: "Students learn privacy, verification, bias awareness and safe technology usage.",
  },
  {
    icon: Users,
    title: "Small Cohorts",
    text: "The programme is designed around participation, feedback and guided building.",
  },
  {
    icon: Eye,
    title: "Visible Outcomes",
    text: "Every learner works towards something that can be presented and explained.",
  },
  {
    icon: Sprout,
    title: "Age-Appropriate Progression",
    text: "The technical depth and project independence increase from Explorers to Innovators.",
  },
];
export function Confidence() {
  return (
    <section className="confidence section">
      <div className="container">
        <div className="confidence-heading">
          <p className="eyebrow">FOR STUDENTS. WITH PARENTS IN MIND.</p>
          <h2>
            Room to experiment.
            <br />A foundation you can trust.
          </h2>
        </div>
        <div className="confidence-grid">
          {confidence.map((c) => (
            <article key={c.title}>
              <c.icon size={24} strokeWidth={1.5} />
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export function About() {
  return (
    <section className="about section" id="about">
      <div className="container instructor-grid">
        <figure className="instructor-portrait">
          <img
            src={instructor.photo}
            srcSet={instructor.photoSrcSet}
            sizes="(max-width: 760px) calc(100vw - 48px), (max-width: 1200px) 40vw, 520px"
            alt="Novneet Patnaik, your NovaAI Academy instructor"
            width={1254}
            height={1254}
            loading="lazy"
            decoding="async"
          />
          <figcaption>THE PERSON BEHIND THE PROGRAMMES</figcaption>
        </figure>
        <div className="instructor-copy">
          <SectionLabel>05 / MEET YOUR INSTRUCTOR</SectionLabel>
          <h2>{instructor.name}</h2>
          <p className="instructor-role">{instructor.role}</p>
          <p className="instructor-intro">{instructor.introduction}</p>
          <dl className="instructor-credentials">
            {instructor.credentials.map(({ title, detail }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
          <p>
            Meet Novneet at a trial class, discuss your learning goals and ask
            how the programmes can fit your starting point.
          </p>
          <div className="instructor-actions">
            <a href="#register" className="button button-lime">
              Book 2 free trial classes <ArrowUpRight size={17} />
            </a>
            <a
              href={instructor.linkedin}
              className="text-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              View my LinkedIn profile <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
      </div>
      <div className="container instructor-projects">
        <p className="eyebrow">SELECTED AI PROJECTS &amp; TOOLS</p>
        <h3>From ideas to working systems.</h3>
        <div className="instructor-project-grid">
          {instructor.projects.map((project) => (
            <article key={project.name}>
              <p className="eyebrow">{project.area}</p>
              <h4>{project.name}</h4>
              <p>{project.description}</p>
            </article>
          ))}
        </div>
        <a
          href={instructor.linkedin}
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          More about my work on LinkedIn <ArrowUpRight size={17} />
        </a>
      </div>
      <div className="container about-grid academy-background">
        <div>
          <SectionLabel>BUILT BY BUILDERS</SectionLabel>
          <h2>
            An academy built
            <br />
            inside an AI company.
          </h2>
        </div>
        <div>
          <p>
            {siteConfig.name} is an initiative by {siteConfig.parent}—an AI
            company building digital growth systems, automation, intelligent
            workflows and advanced AI infrastructure.
          </p>
          <p>
            The academy translates practical technology experience into
            structured, responsible and project-based learning for students.
          </p>
          <a
            href={siteConfig.parentUrl}
            className="text-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Explore {siteConfig.parent} <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}
