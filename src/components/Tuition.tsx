import { ArrowUpRight } from "lucide-react";
import { learningRoutes, tuition } from "../data/tuition";
import { SectionLabel } from "./Shared";
export function Tuition() {
  return (
    <section className="section tuition-section" id="tuition">
      <div className="container">
        <SectionLabel>SCHOOL SUPPORT / YOUR SYLLABUS</SectionLabel>
        <div className="section-heading">
          <h2>{learningRoutes.tuition.name}</h2>
          <p>{learningRoutes.tuition.description}</p>
        </div>
        <p className="eyebrow tuition-options-label">
          ALL BOARDS WELCOME · ENQUIRY OPTIONS
        </p>
        <div className="tuition-options">
          {tuition.options.map((option, i) => (
            <a key={option.id} href="#register" className="tuition-option">
              <span className="eyebrow">{String(i + 1).padStart(2, "0")}</span>
              <span>{option.label}</span>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
        <aside
          className="tuition-exam-support"
          aria-labelledby="exam-support-heading"
        >
          <p className="eyebrow">{tuition.examSupport.schedule}</p>
          <h3 id="exam-support-heading">{tuition.examSupport.heading}</h3>
          <p>{tuition.examSupport.description}</p>
          <p className="exam-support-terms">{tuition.examSupport.terms}</p>
        </aside>
        <div className="tuition-footer">
          <p>{tuition.availability}</p>
          <a href="#register" className="button button-dark">
            Enquire about tuition <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}
