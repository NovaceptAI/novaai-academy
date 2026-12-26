import { useEffect, useRef, useState } from "react";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Cohorts, Philosophy } from "./components/Cohorts";
import { Learning } from "./components/Learning";
import { Programmes } from "./components/Programmes";
import { About, Confidence } from "./components/About";
import { Contact, Footer, TrialClasses } from "./components/Contact";
import { LearningRoutes } from "./components/LearningRoutes";
import { Tuition } from "./components/Tuition";
import BuildLab from "./components/BuildLab";
import { RegistrationJourney } from "./components/RegistrationJourney";
const companyHash = "register-company";
const registrationHashes = ["register", "orientation", "contact", companyHash];
export default function App() {
  // Set from the URL after mounting, so the pre-rendered page always matches.
  const [registration, setRegistration] = useState<
    "student" | "company" | null
  >(null);
  const returnLocation = useRef({
    hash: "#home",
    scroll: 0,
    trigger: null as HTMLElement | null,
  });
  const closeRegistration = () => {
    window.history.replaceState(
      null,
      "",
      window.location.pathname +
        window.location.search +
        returnLocation.current.hash,
    );
    setRegistration(null);
    requestAnimationFrame(() => {
      window.scrollTo({
        top: returnLocation.current.scroll,
        behavior: "instant",
      });
      returnLocation.current.trigger?.focus({ preventScroll: true });
    });
  };
  useEffect(() => {
    const rememberEntry = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest(
              `a[href="#register"], a[href="#${companyHash}"]`,
            )
          : null;
      if (
        anchor &&
        !registrationHashes.includes(window.location.hash.slice(1))
      ) {
        returnLocation.current = {
          hash: window.location.hash || "#home",
          scroll: window.scrollY,
          trigger: anchor as HTMLElement,
        };
      }
    };
    const openProgramme = () => {
      const id = window.location.hash.slice(1);
      if (id === "orientation" || id === "contact") {
        window.history.replaceState(null, "", "#register");
      }
      setRegistration(
        !registrationHashes.includes(id)
          ? null
          : id === companyHash
            ? "company"
            : "student",
      );
      if (id.startsWith("programme-")) {
        const el = document.getElementById(id);
        if (el instanceof HTMLDetailsElement) el.open = true;
      }
    };
    openProgramme();
    window.addEventListener("hashchange", openProgramme);
    document.addEventListener("click", rememberEntry, true);
    return () => {
      window.removeEventListener("hashchange", openProgramme);
      document.removeEventListener("click", rememberEntry, true);
    };
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <LearningRoutes />
        <Cohorts />
        <Philosophy />
        <Learning />
        <Programmes />
        <Tuition />
        <BuildLab />
        <Confidence />
        <About />
        <TrialClasses />
        <Contact />
      </main>
      <Footer />
      <RegistrationJourney
        audience={registration}
        onClose={closeRegistration}
      />
    </>
  );
}
