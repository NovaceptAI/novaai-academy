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
  Check,
  Code2,
  Compass,
  MapPin,
  X,
} from "lucide-react";
import { Brand, WhatsAppLink } from "./Shared";
import { siteConfig } from "../data/site-config";
import interests from "../data/enquiry-interests.json";
import tuitionBoards from "../data/tuition-boards.json";
import {
  trackEnquiryStart,
  trackEnquiryStep,
  trackRegistration,
} from "../lib/analytics";
import "./registration.css";

type Interest = keyof typeof interests;
type Step = "interest" | "class" | "board" | "contact";
const journeySteps = (interest: string): Step[] =>
  interest === "tuition"
    ? ["interest", "class", "board", "contact"]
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
] as const;

export function RegistrationJourney({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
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
      {open && <JourneySteps onClose={onClose} />}
    </dialog>
  );
}

function JourneySteps({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("interest");
  const [direction, setDirection] = useState("forward");
  const [interest, setInterest] = useState<Interest | "">("");
  const [level, setLevel] = useState("");
  const [qualificationYear, setQualificationYear] = useState("");
  const [board, setBoard] = useState("");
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
    }
  }, []);
  useEffect(() => {
    heading.current
      ?.closest("dialog")
      ?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step, saved]);

  const steps = journeySteps(interest);
  const stepIndex = steps.indexOf(step);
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
    completeStep("interest", value);
    move("class");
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
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || saved || !interest || !level || !consent) return;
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
        body: JSON.stringify({
          schemaVersion: "8",
          route: interest,
          ...(interest === "tuition" ? { board } : {}),
          level,
          qualificationYear: level === "Other" ? qualificationYear.trim() : "",
          contact: name.trim(),
          phone: normalizedPhone,
          consent: "yes",
          attendance: siteConfig.trialOffer.selectedPreference,
        }),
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
                I’ll message you on WhatsApp to arrange the timing and address.
              </p>
              <p className="registration-note">
                Your enquiry is received. Trial timings will be confirmed with
                you personally.
              </p>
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
                YOUR NEXT CHAPTER STARTS HERE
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
              {step === "contact" && (
                <div className="registration-contact">
                  <p className="registration-summary">
                    {interest && interests[interest]}
                    <span>·</span>
                    {level}
                    {level === "Other" && qualificationYear.trim()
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
                      <div className="registration-offer">
                        <strong>2 free trial classes · In person</strong>
                        <p>
                          <MapPin size={16} aria-hidden="true" />
                          {siteConfig.location}
                        </p>
                        <p>We’ll confirm timings personally on WhatsApp.</p>
                      </div>
                      <label className="registration-check">
                        <input
                          name="consent"
                          type="checkbox"
                          required
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                        />
                        <span>
                          I am a parent/guardian or adult student. I agree that
                          NovaAI Academy may save these details and contact me
                          on WhatsApp about my learning enquiry and any selected
                          trial classes.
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
        <WhatsAppLink className="registration-whatsapp">
          Message on WhatsApp
        </WhatsAppLink>
      </div>
    </div>
  );
}
