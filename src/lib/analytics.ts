const measurementId = "G-91Y3L1FYEB";
const site = "https://academy.novaceptai.com";
let started = false;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function sendEvent(name: string, parameters: Record<string, string> = {}) {
  if (!started) return;
  try {
    window.gtag?.("event", name, {
      ...parameters,
      send_to: measurementId,
      page_location: `${site}/`,
      page_title: "NovaAI Academy",
    });
  } catch {
    // Analytics must never interrupt registration, downloads or navigation.
  }
}

export function trackRegistration() {
  sendEvent("generate_lead", {
    method: "registration_form",
  });
}

export function trackEnquiryStart() {
  sendEvent("enquiry_start");
}

export function trackEnquiryStep(step: 1 | 2 | 3 | 4, interest: string) {
  if (
    ![1, 2, 3, 4].includes(step) ||
    !["ai", "tuition", "other", "company"].includes(interest)
  )
    return;
  sendEvent("enquiry_step_complete", { step: String(step), interest });
}

export function initAnalytics() {
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (
    started ||
    !import.meta.env.PROD ||
    window.location.origin !== site ||
    !["/", "/index.html"].includes(window.location.pathname) ||
    navigator.webdriver ||
    navigator.doNotTrack === "1" ||
    privacy.globalPrivacyControl
  )
    return;

  let referrer = "";
  try {
    // Retain referral source, never its query string or potentially personal path.
    const source = new URL(document.referrer);
    if (["http:", "https:"].includes(source.protocol))
      referrer = source.origin + "/";
  } catch {
    /* Direct visits have no referrer. */
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    // Google's documented queue format is an Arguments object.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    send_page_view: false,
    page_location: `${site}/`,
    page_referrer: referrer,
    page_title: "NovaAI Academy",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: "academy.novaceptai.com",
    cookie_flags: "SameSite=Lax;Secure",
  });
  started = true;
  sendEvent("page_view");

  document.addEventListener(
    "click",
    (event) => {
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (!link) return;
      const target = new URL(link.href, site);
      if (target.hostname === "wa.me") {
        sendEvent("whatsapp_click", {
          placement: link.closest("#register") ? "registration" : "general",
        });
      } else if (
        target.origin === site &&
        target.pathname === "/downloads/NovaAI_Academy_Syllabus.pdf"
      ) {
        sendEvent("file_download", {
          file_name: "NovaAI_Academy_Syllabus.pdf",
          file_extension: "pdf",
        });
      }
    },
    { capture: true },
  );

  const script = document.createElement("script");
  script.async = true;
  script.fetchPriority = "low";
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  script.referrerPolicy = "strict-origin";
  script.id = "academy-google-analytics";
  document.head.appendChild(script);
}
