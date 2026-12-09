/**
 * LadhaQuest analytics helper.
 *
 * Respects cookie consent: reads `ladhaquest_cookie_preferences` from
 * localStorage. Only fires when `analytics === true`.
 * In development mode (import.meta.env.DEV) events are also logged to console
 * even without consent, for debugging.
 *
 * Push destinations:
 *  - window.dataLayer  (GTM / GA4)
 *  - window.plausible  (Plausible Analytics)
 *
 * Tags are injected only after consent via ensureAnalyticsTags().
 * Never throws — analytics must not break the user experience.
 */

/** Blueprint + growth-playbook event name constants. */
export const EVENTS = {
  SEARCH_PERFORMED: "search_performed",
  SEARCH_ZERO_RESULT: "search_zero_result",
  FILTER_APPLIED: "filter_applied",
  RECIPE_VIEWED: "recipe_viewed",
  RECIPE_SAVED: "recipe_saved",
  JUMP_TO_RECIPE: "jump_to_recipe",
  SCALE_SERVINGS: "scale_servings",
  TOGGLE_UNITS: "toggle_units",
  PLAY_PRONUNCIATION: "play_pronunciation",
  SUBSTITUTION_REQUESTED: "substitution_requested",
  SUBSTITUTION_VIEWED: "substitution_viewed",
  SUBSTITUTION_ACCEPT: "substitution_accept",
  SUBSTITUTION_REJECT: "substitution_reject",
  SUBSTITUTION_FEEDBACK: "substitution_feedback",
  COOK_MODE_STARTED: "cook_mode_started",
  COOK_MODE_STEP_COMPLETED: "step_completed",
  COOK_MODE_COMPLETED: "cook_mode_completed",
  COMPLETE_DISH: "complete_dish",
  PLAN_CREATED: "plan_created",
  ADD_TO_SHOPPING_LIST: "add_to_shopping_list",
  SHOPPING_LIST_EXPORTED: "shopping_list_exported",
  NEWSLETTER_SIGNUP: "newsletter_signup",
  SHARE: "share",
  EARN_STAMP: "earn_stamp",
  CREATOR_SUBMISSION_STARTED: "creator_submission_started",
  CREATOR_SUBMISSION_PUBLISHED: "creator_submission_published",
  AFFILIATE_CLICK: "affiliate_click",
  PANTRY_MATCH: "pantry_match",
  PANTRY_EXPERIMENT_EXPOSURE: "pantry_experiment_exposure",
  PANTRY_COOK_CONFIRMED: "pantry_cook_confirmed",
  PANTRY_FALSE_READY_REPORT: "pantry_false_ready_report",
  PANTRY_SAFETY_REPORT: "pantry_safety_report",
  ALIAS_REVIEWED: "alias_reviewed",
  FIRST_RATING_PROMPT_SHOWN: "first_rating_prompt_shown",
  FIRST_RATING_PROMPT_CLICKED: "first_rating_prompt_clicked",
  FIRST_RATING_CHECKLIST_TOGGLED: "first_rating_checklist_toggled",
  SEO_TITLE_EXPERIMENT_EXPOSURE: "seo_title_experiment_exposure",
  NEWSLETTER_WELCOME_SHOWN: "newsletter_welcome_shown",
  AI_CITATION_CLICK: "ai_citation_click",
  OPEN_DATA_DOWNLOAD: "open_data_download",
  FOR_YOU_MODULE_VIEW: "for_you_module_view",
  ONBOARDING_SHOWN: "onboarding_shown",
  ONBOARDING_COMPLETED: "onboarding_completed",
  ONBOARDING_SKIPPED: "onboarding_skipped",
  ACTIVATION_FIRST_COOK: "activation_first_cook",
  CHALLENGE_LIST_VIEW: "challenge_list_view",
  CHALLENGE_RECIPE_CLICK: "challenge_recipe_click",
  UI_LOCALE_CHANGED: "ui_locale_changed",
  FIRST_COOK_GUIDE_CLICK: "first_cook_guide_click",
  NEWSLETTER_WELCOME_EMAIL_QUEUED: "newsletter_welcome_email_queued",
  PREMIUM_WAITLIST_JOINED: "premium_waitlist_joined",
  ANSWER_FIRST_EXPERIMENT_EXPOSURE: "answer_first_experiment_exposure",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

const COOKIE_PREFERENCES_KEY = "ladhaquest_cookie_preferences";

/** Public container. Override with VITE_GTM_ID if the container changes. */
const DEFAULT_GTM_ID = "GTM-WJT5WCDB";
/** Public GA4 stream. Override with VITE_GA_MEASUREMENT_ID if the property changes. */
const DEFAULT_GA_MEASUREMENT_ID = "G-82JR8W491W";

type AnalyticsEnv = {
  VITE_GTM_ID?: string;
  VITE_GA_MEASUREMENT_ID?: string;
  VITE_PLAUSIBLE_DOMAIN?: string;
  DEV?: boolean;
};

function env(): AnalyticsEnv {
  try {
    return ((import.meta as { env?: AnalyticsEnv }).env || {}) as AnalyticsEnv;
  } catch {
    return {};
  }
}

function isAnalyticsConsented(): boolean {
  try {
    const raw = localStorage.getItem(COOKIE_PREFERENCES_KEY);
    if (!raw) return false;
    const prefs = JSON.parse(raw) as { analytics?: boolean };
    return prefs.analytics === true;
  } catch {
    return false;
  }
}

function ensureDataLayer(): unknown[] {
  const w = window as unknown as { dataLayer?: unknown[] };
  if (!Array.isArray(w.dataLayer)) w.dataLayer = [];
  return w.dataLayer;
}

let tagsInjected = false;

/**
 * Inject GTM / gtag / Plausible only after analytics consent.
 * Safe to call repeatedly; no-ops when IDs are unset or already loaded.
 */
export function ensureAnalyticsTags(): void {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (!isAnalyticsConsented()) return;
    if (tagsInjected) return;

    const { VITE_GTM_ID, VITE_GA_MEASUREMENT_ID, VITE_PLAUSIBLE_DOMAIN } = env();
    const gtmId = String(VITE_GTM_ID || "").trim() || DEFAULT_GTM_ID;
    const gaId = String(VITE_GA_MEASUREMENT_ID || "").trim() || DEFAULT_GA_MEASUREMENT_ID;
    const plausibleDomain = String(VITE_PLAUSIBLE_DOMAIN || "").trim();

    const dataLayer = ensureDataLayer();
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: unknown[];
    };
    w.gtag =
      w.gtag ||
      function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };

    if (gtmId && !document.getElementById("lq-gtm")) {
      dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      w.gtag("js", new Date());
      const s = document.createElement("script");
      s.id = "lq-gtm";
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
      document.head.appendChild(s);
    }

    if (gaId && !document.getElementById("lq-gtag")) {
      const s = document.createElement("script");
      s.id = "lq-gtag";
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
      w.gtag("js", new Date());
      w.gtag("config", gaId, { anonymize_ip: true });
    }

    if (plausibleDomain && !document.getElementById("lq-plausible")) {
      const s = document.createElement("script");
      s.id = "lq-plausible";
      s.defer = true;
      s.dataset.domain = plausibleDomain;
      s.src = "https://plausible.io/js/script.js";
      document.head.appendChild(s);
    }

    tagsInjected = Boolean(gtmId || gaId || plausibleDomain);
  } catch {
    // Never throw.
  }
}

/** Remove injected tags when consent is withdrawn (best-effort). */
export function teardownAnalyticsTags(): void {
  try {
    ["lq-gtm", "lq-gtag", "lq-plausible"].forEach((id) => {
      document.getElementById(id)?.remove();
    });
    tagsInjected = false;
  } catch {
    // ignore
  }
}

/**
 * Apply consent change: load tags when analytics is on, tear down when off.
 */
export function syncAnalyticsConsent(analyticsEnabled: boolean): void {
  if (analyticsEnabled) ensureAnalyticsTags();
  else teardownAnalyticsTags();
}

/**
 * Track an analytics event.
 *
 * @param event - Event name (use EVENTS constants).
 * @param props - Optional event properties.
 */
export function track(event: string, props?: Record<string, unknown>): void {
  try {
    const isDev = Boolean(env().DEV);

    if (isDev) {
      console.debug("[analytics]", event, props);
    }

    if (!isAnalyticsConsented()) return;

    ensureAnalyticsTags();

    const payload = { event, ...props };

    type WithDataLayer = { dataLayer?: unknown[] };
    if (typeof window !== "undefined" && Array.isArray((window as unknown as WithDataLayer).dataLayer)) {
      ((window as unknown as WithDataLayer).dataLayer as unknown[]).push(payload);
    }

    type WithPlausible = { plausible?: (e: string, o?: { props?: Record<string, unknown> }) => void };
    if (
      typeof window !== "undefined" &&
      typeof (window as unknown as WithPlausible).plausible === "function"
    ) {
      (window as unknown as WithPlausible).plausible!(event, props ? { props } : undefined);
    }

    type WithGtag = { gtag?: (...args: unknown[]) => void };
    if (typeof window !== "undefined" && typeof (window as unknown as WithGtag).gtag === "function") {
      (window as unknown as WithGtag).gtag!("event", event, props || {});
    }
  } catch {
    // Never throw — analytics must not break the app.
  }
}
