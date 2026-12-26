import { ArrowDown, ArrowUpRight } from "lucide-react";
import { companyProgramme } from "../data/company";
import { cohorts, siteConfig } from "../data/site-config";
import { SectionLabel } from "./Shared";
const artOrder = ["explorers", "builders", "innovators", "teams"];
export function CohortArt({ kind }: { kind: string }) {
  return (
    <div className={`cohort-art art-${kind}`} aria-hidden="true">
      <div className="art-grid" />
      {kind === "explorers" ? (
        <>
          <i />
          <i />
          <i />
          <span className="discovery-point" />
          <span className="art-plus">+</span>
        </>
      ) : kind === "builders" ? (
        <>
          <i />
          <i />
          <i />
          <i />
          <span className="art-plus">+</span>
        </>
      ) : kind === "teams" ? (
        <>
          <i />
          <b />
          <b />
          <b />
          <b />
          <b />
          <b />
          <span className="art-plus">+</span>
        </>
      ) : (
        <>
          <i />
          <i />
          <i />
          <span className="network-core" />
          <b />
          <b />
          <b />
        </>
      )}
      <span className="art-coordinate">N / 0{artOrder.indexOf(kind) + 1}</span>
    </div>
  );
}
// The card opens the programme details, like the others. It also has its own
// quote link, so it cannot be one large anchor.
function CompanyCard() {
  const p = companyProgramme;
  return (
    <div className={`cohort-card cohort-card-split ${p.color}`}>
      <div className="card-top">
        <span className="eyebrow">
          0{cohorts.length + 1} / {p.audience.toUpperCase()}
        </span>
        <ArrowUpRight size={20} />
      </div>
      <CohortArt kind={p.id} />
      <div className="cohort-card-copy">
        <p className="eyebrow">{p.tag}</p>
        <h3>
          <a href={`#programme-${p.id}`}>{p.name}</a>
        </h3>
        <p>{p.description}</p>
        <p className="cohort-price">{p.price}</p>
        <p>
          {p.groupSize} · {p.delivery}
        </p>
        <div className="skill-tags">
          {p.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <a className="card-link" href={p.enquiryHref}>
          {p.cta} <ArrowUpRight size={18} />
        </a>
      </div>
    </div>
  );
}
export function Cohorts() {
  return (
    <section className="section light-section" id="cohorts">
      <div className="container">
        <SectionLabel>01 / CHOOSE YOUR PATH</SectionLabel>
        <div className="section-heading">
          <h2>
            From first experiments
            <br />
            to serious builds<span className="accent-dot">.</span>
          </h2>
          <p>
            Start at the level that fits your current experience and progress
            towards creating technology you can understand, explain and
            demonstrate.
          </p>
        </div>
        <div className="cohort-cards">
          {cohorts.map((c, i) => (
            <a
              className={`cohort-card ${c.color}`}
              href={`#programme-${c.id}`}
              key={c.id}
            >
              <div className="card-top">
                <span className="eyebrow">
                  0{i + 1} / {c.audience.toUpperCase()}
                </span>
                <ArrowUpRight size={20} />
              </div>
              <CohortArt kind={c.id} />
              <div className="cohort-card-copy">
                <p className="eyebrow">{c.tag}</p>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
                <p className="cohort-price">
                  ₹{c.monthlyFee.toLocaleString("en-IN")}/month
                </p>
                <p>
                  {c.intakeSeats} seats · {c.batchSize} students per batch
                </p>
                <div className="skill-tags">
                  {c.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="card-link">
                  Explore the programme <ArrowUpRight size={18} />
                </div>
              </div>
            </a>
          ))}
          <CompanyCard />
        </div>
        <div className="path-footer">
          <span>{siteConfig.toolsBenefitScoped}</span>
          <span className="eyebrow">
            EXPLORE <ArrowUpRight size={14} /> BUILD <ArrowUpRight size={14} />{" "}
            INNOVATE
          </span>
        </div>
      </div>
    </section>
  );
}
export function Philosophy() {
  return (
    <section className="philosophy">
      <div className="philosophy-light">
        <p className="eyebrow">THE MINDSET / 01</p>
        <h2>
          DON’T JUST
          <br />
          CONSUME
          <br />
          TECHNOLOGY<span>.</span>
        </h2>
        <p>
          Learn how AI works, where it fails, how to question its output and how
          to use it responsibly.
        </p>
        <span className="philosophy-symbol" aria-hidden="true">
          ↘
        </span>
      </div>
      <div className="philosophy-creative">
        <p className="eyebrow">THE PRACTICE / 02</p>
        <h2>
          BUILD
          <br />
          SOMETHING
          <br />
          <span>REAL.</span>
        </h2>
        <p>
          Every learner progresses through guided experimentation towards a
          project they can understand, explain and demonstrate.
        </p>
        <div className="principles">
          {[
            "Understand before automating",
            "Verify before trusting",
            "Build before claiming mastery",
          ].map((p, i) => (
            <div key={p}>
              <span>0{i + 1}</span>
              {p}
              <ArrowDown size={14} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
