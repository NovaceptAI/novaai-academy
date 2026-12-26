import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Code2,
  Compass,
  MapPin,
  X,
} from "lucide-react";
import { Brand, WhatsAppLink } from "./Shared";
import { siteConfig } from "../data/site-config";
import studentInterests from "../data/enquiry-interests.json";
import companyEnquiry from "../data/company-enquiry.json";
import { companyProgramme } from "../data/company";
import tuitionBoards from "../data/tuition-boards.json";
import {
  trackEnquiryStart,
  trackEnquiryStep,
  trackRegistration,
} from "../lib/analytics";
import "./registration.css";

const interests = { ...studentInterests, company: companyEnquiry.label };
type Interest = keyof typeof interests;
type Step = "interest" | "class" | "board" | "company" | "contact";
const journeySteps = (interest: string): Step[] =>
  interest === "tuition"
    ? ["interest", "class", "board", "contact"]
    : interest === "company"
      ? ["interest", "company", "contact"]
      : ["interest", "class", "contact"];
const choices = [
  {
    id: "ai",
    icon: Code2,
    description: "Explore AI, learn to code and bring your ideas to life.",
  },
  {
    id: "tuition",
    icon: BookOpen,
    description:
      "Understand school concepts and practice for your computer subject.",
  },
  {
    id: "other",
    icon: Compass,
    description: "Tell us where you are. We’ll find a starting point together.",
  },
  {
    id: "company",
    icon: Building2,
    description: companyProgramme.description,
  },
] as const;

export function RegistrationJourney({
  audience,
  onClose,
}: {
  audience: "student" | "company" | null;
  onClose: () => void;
}) {
  const open = audience !== null;
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);
  return (
    <dialog
      id="register"
      ref={dialog}
      className="registration-journey"
      aria-label="NovaAI Academy registration"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open && (
        <JourneySteps
          key={audience}
          company={audience === "company"}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

function JourneySteps({
  company,
  onClose,
}: {
  company: boolean;
  onClose: () => void;
}) {
  // "Request a quote" links skip the interest question.
  const [step, setStep] = useState<Step>(company ? "company" : "interest");
  const [direction, setDirection] = useState("forward");
  const [interest, setInterest] = useState<Interest | "">(
    company ? "company" : "",
  );
  const [level, setLevel] = useState("");
  const [qualificationYear, setQualificationYear] = useState("");
  const [board, setBoard] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [trainingMode, setTrainingMode] = useState("");
  const [trainingGoals, setTrainingGoals] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const qualificationInput = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const completed = useRef(new Set<string>());
  const submitting = useRef(false);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      trackEnquiryStart();
      if (company) {
        completed.current.add("company:interest");
        trackEnquiryStep(1, "company");
      }
    }
  }, [company]);
  useEffect(() => {
    heading.current
      ?.closest("dialog")
      ?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step, saved]);

  const steps = journeySteps(interest);
  const stepIndex = steps.indexOf(step);
  const isCompany = interest === "company";
  function completeStep(value: Step, selectedInterest: Interest) {
    const key = `${selectedInterest}:${value}`;
    if (completed.current.has(key)) return;
    completed.current.add(key);
    trackEnquiryStep(
      (journeySteps(selectedInterest).indexOf(value) + 1) as 1 | 2 | 3 | 4,
      selectedInterest,
    );
  }
  function move(next: Step) {
    setDirection(steps.indexOf(next) < stepIndex ? "back" : "forward");
    setError("");
    setStep(next);
  }
  function chooseInterest(value: Interest) {
    setInterest(value);
    if (value === "tuition" && level === "University") setLevel("");
    // Companies and students agree to different wording, so ask again.
    if ((value === "company") !== (interest === "company")) setConsent(false);
    completeStep("interest", value);
    move(value === "company" ? "company" : "class");
  }
  function chooseLevel(value: string) {
    setLevel(value);
    if (value === "Other") {
      requestAnimationFrame(() => qualificationInput.current?.focus());
    } else if (interest) {
      completeStep("class", interest);
      move(interest === "tuition" ? "board" : "contact");
    }
  }
  function chooseBoard(value: string) {
    setBoard(value);
    completeStep("board", "tuition");
    move("contact");
  }
  function saveCompanyDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trainingGoals.trim()) {
      setError("Please tell us what your team wants to learn.");
      return;
    }
    completeStep("company", "company");
    move("contact");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || saved || !interest || !consent) return;
    if (!isCompany && !level) return;
    if (interest === "tuition" && !tuitionBoards.includes(board)) {
      move("board");
      return;
    }
    const rawPhone = phone.trim();
    let normalizedPhone = rawPhone.replace(/[\s()+-]/g, "");
    if (normalizedPhone.length === 10 && !rawPhone.startsWith("+"))
      normalizedPhone = `91${normalizedPhone}`;
    if (!/^[1-9]\d{9,14}$/.test(normalizedPhone)) {
      setError("Please enter a valid WhatsApp number with 10–15 digits.");
      return;
    }
    submitting.current = true;
    setPending(true);
    setError("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/orientation", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCompany
            ? {
                schemaVersion: "9",
                route: "company",
                company: companyName.trim(),
                teamSize: teamSize.trim(),
                trainingMode,
                trainingGoals: trainingGoals.trim(),
                contact: name.trim(),
                email: email.trim(),
                phone: normalizedPhone,
                consent: "yes",
              }
            : {
                schemaVersion: "8",
                route: interest,
                ...(interest === "tuition" ? { board } : {}),
                level,
                qualificationYear:
                  level === "Other" ? qualificationYear.trim() : "",
                contact: name.trim(),
                phone: normalizedPhone,
                consent: "yes",
                attendance: siteConfig.trialOffer.selectedPreference,
              },
        ),
      });
      if (!response.ok)
        throw new Error(
          response.status === 429
            ? "Too many attempts. Please wait a few minutes or message us on WhatsApp."
            : "We could not save your enquiry. Your answers are still here. Please try again or message us on WhatsApp.",
        );
      const result = await response.json().catch(() => null);
      if (typeof result?.reference !== "string" || !result.reference)
        throw new Error(
          "Your enquiry could not be confirmed. Please try again.",
        );
      setSaved(true);
      completeStep("contact", interest);
      trackRegistration();
    } catch (err) {
      setError(
        controller.signal.aborted
          ? "The request timed out. Your answers are still here. Please try again or message us on WhatsApp."
          : err instanceof TypeError
            ? "Could not reach the registration service. Your answers are still here. Please try again."
            : err instanceof Error
              ? err.message
              : "Please try again.",
      );
    } finally {
      window.clearTimeout(timer);
      submitting.current = false;
      setPending(false);
    }
  }

  const title =
    step === "interest"
      ? "What would you like to explore?"
      : step === "class"
        ? "Which class is the student in?"
        : step === "board"
          ? "Which board does the student follow?"
          : step === "company"
            ? "Tell us about your team."
            : isCompany
              ? "Where should we send your quote?"
              : "Let’s arrange your free trial classes.";
  return (
    <div className="registration-shell">
      <div className="registration-topbar">
        <Brand />
        <button
          className="registration-close"
          type="button"
          onClick={onClose}
          aria-label="Close registration"
        >
          <X size={19} /> Close
        </button>
      </div>
      <div className="registration-body">
        {!saved && (
          <div className="registration-progress">
            <div className="registration-progress-top">
              <button
                type="button"
                onClick={() => {
                  if (stepIndex > 0) move(steps[stepIndex - 1]);
                }}
                disabled={step === "interest" || pending}
                className="registration-back"
              >
                <ArrowLeft size={17} /> Back
              </button>
              <span className="eyebrow">
                Step {stepIndex + 1} of {steps.length}
              </span>
            </div>
            <ol aria-label="Registration progress">
              {steps.map((label, index) => (
                <li
                  key={label}
                  aria-current={stepIndex === index ? "step" : undefined}
                  data-complete={stepIndex > index}
                >
                  <span />
                  {label.charAt(0).toUpperCase() + label.slice(1)}
                </li>
              ))}
            </ol>
          </div>
        )}
        <section
          className={`registration-panel ${saved ? "registration-confirmation" : ""}`}
          key={saved ? "saved" : step}
          data-direction={direction}
          aria-labelledby="registration-heading"
        >
          {saved ? (
            <>
              <div className="registration-success-icon">
                <Check size={32} />
              </div>
              <h1 id="registration-heading" ref={heading} tabIndex={-1}>
                Thanks, {name.trim()}. Your enquiry is saved.
              </h1>
              <p className="registration-description">
                {isCompany
                  ? `I’ll get in touch on WhatsApp or email with a quote for ${companyName.trim()}.`
                  : "I’ll message you on WhatsApp to arrange the timing and address."}
              </p>
              {!isCompany && (
                <p className="registration-note">
                  Your enquiry is received. Trial timings will be confirmed with
                  you personally.
                </p>
              )}
              <button
                type="button"
                className="button button-lime"
                onClick={onClose}
              >
                Back to the website <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <>
              <p className="eyebrow registration-kicker">
                {isCompany && step !== "interest"
                  ? companyProgramme.name.toUpperCase()
                  : "YOUR NEXT CHAPTER STARTS HERE"}
              </p>
              <h1 id="registration-heading" ref={heading} tabIndex={-1}>
                {title}
              </h1>
              {step !== "contact" && (
                <p className="registration-description">
                  {step === "interest"
                    ? "A new skill, a school subject, or something you’re curious about."
                    : step === "class"
                      ? "We’ll help find the right starting point for you."
                      : step === "company"
                        ? "A few details help us suggest the right session."
                        : "Select your school board."}
                </p>
              )}
              {step === "interest" && (
                <div
                  className="registration-choices interest-choices"
                  role="group"
                  aria-labelledby="registration-heading"
                >
                  {choices.map(({ id, icon: Icon, description }) => (
                    <button
                      type="button"
                      key={id}
                      className={`registration-choice choice-${id}`}
                      aria-label={interests[id]}
                      aria-pressed={interest === id}
                      onClick={() => chooseInterest(id)}
                    >
                      <Icon size={26} aria-hidden="true" />
                      <strong>{interests[id]}</strong>
                      <span>{description}</span>
                      <ArrowRight
                        className="choice-arrow"
                        size={20}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              )}
              {step === "class" && (
                <>
                  <div
                    className="registration-choices class-choices"
                    role="group"
                    aria-labelledby="registration-heading"
                  >
                    {siteConfig.enquiry.classes
                      .filter(
                        (value) =>
                          interest !== "tuition" || value !== "University",
                      )
                      .map((value) => (
                        <button
                          type="button"
                          key={value}
                          className="registration-choice"
                          aria-pressed={level === value}
                          onClick={() => chooseLevel(value)}
                        >
                          {value}
                          <ArrowRight size={18} aria-hidden="true" />
                        </button>
                      ))}
                  </div>
                  {level === "Other" && (
                    <div className="registration-other">
                      <label htmlFor="qualification-year">
                        Qualification / year <span>(optional)</span>
                      </label>
                      <input
                        id="qualification-year"
                        ref={qualificationInput}
                        value={qualificationYear}
                        maxLength={150}
                        onChange={(e) => setQualificationYear(e.target.value)}
                        placeholder="e.g. IGCSE Year 10 or IB Diploma Year 1"
                      />
                      <button
                        type="button"
                        className="button button-lime"
                        onClick={() => {
                          if (interest) completeStep("class", interest);
                          move(interest === "tuition" ? "board" : "contact");
                        }}
                      >
                        Continue <ArrowRight size={18} />
                      </button>
                    </div>
                  )}
                </>
              )}
              {step === "board" && (
                <div
                  className="registration-choices board-choices"
                  role="group"
                  aria-labelledby="registration-heading"
                >
                  {tuitionBoards.map((value) => (
                    <button
                      type="button"
                      key={value}
                      className="registration-choice"
                      aria-pressed={board === value}
                      onClick={() => chooseBoard(value)}
                    >
                      {value}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              {step === "company" && (
                <form
                  className="registration-company"
                  onSubmit={saveCompanyDetails}
                >
                  <label htmlFor="company-name">
                    Company name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="company-name"
                    name="company"
                    autoComplete="organization"
                    required
                    maxLength={150}
                    pattern=".*\S.*"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company name"
                  />
                  <label htmlFor="team-size">
                    Team size <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="team-size"
                    name="teamSize"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    max={9999}
                    step={1}
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    placeholder="Number of people to train"
                  />
                  <fieldset>
                    <legend>
                      Where would you like the training?{" "}
                      <span aria-hidden="true">*</span>
                    </legend>
                    <div className="registration-modes">
                      {companyEnquiry.modes.map((mode) => (
                        <label key={mode}>
                          <input
                            type="radio"
                            name="trainingMode"
                            required
                            value={mode}
                            checked={trainingMode === mode}
                            onChange={() => setTrainingMode(mode)}
                          />
                          {mode}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label htmlFor="training-goals">
                    What does your team want to learn?{" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="training-goals"
                    name="trainingGoals"
                    required
                    rows={4}
                    maxLength={1500}
                    value={trainingGoals}
                    onChange={(e) => {
                      setTrainingGoals(e.target.value);
                      setError("");
                    }}
                    placeholder="e.g. everyday AI tools, automating reports, or AI for developers"
                    aria-describedby={error ? "company-error" : undefined}
                  />
                  {error && (
                    <p id="company-error" role="alert" className="form-error">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="button button-lime registration-submit"
                  >
                    Continue <ArrowRight size={18} />
                  </button>
                </form>
              )}
              {step === "contact" && (
                <div className="registration-contact">
                  <p className="registration-summary">
                    {interest && interests[interest]}
                    <span>·</span>
                    {isCompany ? (
                      <>
                        {companyName.trim()}
                        <span>·</span>
                        {teamSize} {teamSize === "1" ? "person" : "people"}
                        <span>·</span>
                        {trainingMode}
                      </>
                    ) : (
                      level
                    )}
                    {!isCompany && level === "Other" && qualificationYear.trim()
                      ? ` — ${qualificationYear.trim()}`
                      : ""}
                    {interest === "tuition" && board && (
                      <>
                        <span>·</span>
                        {board}
                      </>
                    )}
                  </p>
                  <form onSubmit={submit}>
                    <fieldset disabled={pending}>
                      <legend className="sr-only">Your contact details</legend>
                      <label htmlFor="registration-name">
                        Name <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="registration-name"
                        name="name"
                        autoComplete="name"
                        required
                        maxLength={100}
                        pattern=".*\S.*"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Name"
                      />
                      {isCompany && (
                        <>
                          <label htmlFor="registration-email">
                            Work email <span aria-hidden="true">*</span>
                          </label>
                          <input
                            id="registration-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            maxLength={254}
                            pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
                            title="Enter an email address like name@company.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@company.com"
                          />
                        </>
                      )}
                      <label htmlFor="registration-phone">
                        WhatsApp number <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="registration-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        maxLength={22}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setError("");
                        }}
                        placeholder="Mobile number"
                        aria-describedby={
                          error ? "registration-error" : undefined
                        }
                      />
                      {!isCompany && (
                        <div className="registration-offer">
                          <strong>2 free trial classes · In person</strong>
                          <p>
                            <MapPin size={16} aria-hidden="true" />
                            {siteConfig.location}
                          </p>
                          <p>We’ll confirm timings personally on WhatsApp.</p>
                        </div>
                      )}
                      <label className="registration-check">
                        <input
                          name="consent"
                          type="checkbox"
                          required
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                        />
                        <span>
                          {isCompany
                            ? "I agree that NovaAI Academy may save these details and contact me on WhatsApp and by email about this training enquiry."
                            : "I am a parent/guardian or adult student. I agree that NovaAI Academy may save these details and contact me on WhatsApp about my learning enquiry and any selected trial classes."}
                        </span>
                      </label>
                      {error && (
                        <p
                          id="registration-error"
                          role="alert"
                          className="form-error"
                        >
                          {error}
                        </p>
                      )}
                      <button
                        className="button button-lime registration-submit"
                        type="submit"
                        disabled={pending}
                      >
                        {pending
                          ? "Saving your enquiry…"
                          : isCompany
                            ? companyProgramme.cta
                            : "Request my free trial classes"}
                        <ArrowRight size={18} />
                      </button>
                    </fieldset>
                  </form>
                </div>
              )}
            </>
          )}
        </section>
      </div>
      <div className="registration-footer">
        <span>Prefer a conversation?</span>
        <WhatsAppLink
          className="registration-whatsapp"
          message={isCompany ? companyEnquiry.whatsappMessage : undefined}
        >
          Message on WhatsApp
        </WhatsAppLink>
      </div>
    </div>
  );
}
