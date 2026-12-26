import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Check, MapPin } from "lucide-react";
import { siteConfig } from "../data/site-config";
import { Brand, WhatsAppLink } from "./Shared";
export function TrialClasses() {
  return (
    <section className="founding">
      <div className="container founding-inner">
        <div>
          <p className="eyebrow">TRY IT IN PERSON</p>
          <h2>
            BOOK 2 FREE
            <br />
            TRIAL CLASSES<span>↗</span>
          </h2>
          <p>
            Explore AI, try coding and meet your instructor. Leave your details
            or message us on WhatsApp to arrange your two free in-person
            classes. We’ll confirm timings with you personally.
          </p>
          <div className="founding-actions">
            <a href="#register" className="button button-dark">
              Book free trial classes <ArrowUpRight size={18} />
            </a>
            <WhatsAppLink className="button founding-whatsapp">
              Chat on WhatsApp
            </WhatsAppLink>
          </div>
        </div>
        <div className="founding-details">
          <p>
            <CalendarDays size={19} />2 free classes · Timings confirmed on
            WhatsApp
          </p>
          <p>
            <MapPin size={19} />
            {siteConfig.location}
          </p>
          <p>
            <Check size={17} />
            Class 6–12 and university students
          </p>
          <p>
            <Check size={17} />
            {siteConfig.toolsBenefit}
          </p>
        </div>
      </div>
    </section>
  );
}
export function Contact() {
  return (
    <section className="contact section" id="contact-entry">
      <div className="container contact-grid">
        <div className="contact-intro">
          <p className="eyebrow">
            <span className="status-dot" /> YOUR NEXT CHAPTER
          </p>
          <h2>
            Let’s find your
            <br />
            starting point<span>.</span>
          </h2>
          <p>
            Choose your interest and class, then leave your name and WhatsApp
            number. I’ll get in touch personally to arrange your free trial
            classes.
          </p>
          <div className="contact-location">
            <MapPin size={20} />
            <p>{siteConfig.location}</p>
          </div>
        </div>
        <div className="registration-invitation">
          <p className="eyebrow">A FEW SMALL STEPS. ONE BIG START.</p>
          <h3>Curious? Start here.</h3>
          <p>
            2 free trial classes · In person
            <br />
            Timings confirmed on WhatsApp.
          </p>
          <a className="button button-lime" href="#register">
            Book free trial classes <ArrowUpRight size={19} />
          </a>
          <WhatsAppLink className="text-link">Message on WhatsApp</WhatsAppLink>
        </div>
      </div>
    </section>
  );
}
export function Footer() {
  // Added in the browser: a year fixed at build time would go out of date.
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return (
    <footer>
      <div className="container">
        <div className="footer-top">
          <div>
            <Brand />
            <p>
              Practical AI education for the
              <br />
              next generation of builders.
            </p>
          </div>
          <div className="footer-nav">
            <a href="#cohorts">AI &amp; Coding Programmes</a>
            <a href="#tuition">School Computer Tuition</a>
            <a href="#how-it-works">How It Works</a>
            <a
              href={siteConfig.parentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              About {siteConfig.parent} ↗
            </a>
          </div>
          <div className="footer-nav">
            <a href="#register">Contact</a>
            {/* TODO: Enable Privacy and Terms links after legal review and publication. */}
            <span aria-disabled="true" title="Pending legal review">
              Privacy <small>Coming soon</small>
            </span>
            <span aria-disabled="true" title="Pending legal review">
              Terms <small>Coming soon</small>
            </span>
          </div>
          <div className="footer-contact">
            <p>{siteConfig.location}</p>
            <a href={`https://wa.me/${siteConfig.whatsapp}`}>
              WhatsApp: {siteConfig.displayPhone} ↗
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {year} {siteConfig.name} by {siteConfig.parent}
          </span>
          <span className="eyebrow">STAY CURIOUS. BUILD SOMETHING.</span>
          <a href="#home">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
