/**
 * Lightweight UI chrome strings for African-language locales (R5-4).
 * Full route trees / content translation remain a later programme.
 */

export const UI_LOCALES = ["en", "sw", "yo", "ha", "zu", "am"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

export const UI_LOCALE_LABELS: Record<UiLocale, string> = {
  en: "English",
  sw: "Kiswahili",
  yo: "Yorùbá",
  ha: "Hausa",
  zu: "isiZulu",
  am: "አማርኛ",
};

type UiKey =
  | "nav.recipes"
  | "nav.pantry"
  | "nav.passport"
  | "nav.challenges"
  | "cta.startCooking"
  | "cta.jumpToRecipe"
  | "home.forYou"
  | "home.trending"
  | "locale.hint";

const STRINGS: Record<UiLocale, Record<UiKey, string>> = {
  en: {
    "nav.recipes": "Recipes",
    "nav.pantry": "Pantry",
    "nav.passport": "Passport",
    "nav.challenges": "Challenges",
    "cta.startCooking": "Start cooking",
    "cta.jumpToRecipe": "Jump to recipe",
    "home.forYou": "Picked For You",
    "home.trending": "Trending Recipes",
    "locale.hint": "UI language (beta)",
  },
  sw: {
    "nav.recipes": "Mapishi",
    "nav.pantry": "Ghala",
    "nav.passport": "Pasipoti",
    "nav.challenges": "Changamoto",
    "cta.startCooking": "Anza kupika",
    "cta.jumpToRecipe": "Nenda kwenye mapishi",
    "home.forYou": "Kwa Ajili Yako",
    "home.trending": "Mapishi Yanayovuma",
    "locale.hint": "Lugha ya kiolesura (beta)",
  },
  yo: {
    "nav.recipes": "Àwọn oúnjẹ",
    "nav.pantry": "Ilé ìkójọ",
    "nav.passport": "Pasipọ̀tù",
    "nav.challenges": "Ìpèníjà",
    "cta.startCooking": "Bẹ̀rẹ̀ sí síse",
    "cta.jumpToRecipe": "Lọ sí oúnjẹ",
    "home.forYou": "Fún Ọ",
    "home.trending": "Àwọn oúnjẹ tó ń gbajúmọ̀",
    "locale.hint": "Èdè UI (beta)",
  },
  ha: {
    "nav.recipes": "Girke-girke",
    "nav.pantry": "Rumfar kayan abinci",
    "nav.passport": "Fasfo",
    "nav.challenges": "Ƙalubale",
    "cta.startCooking": "Fara dafa abinci",
    "cta.jumpToRecipe": "Je zuwa girke-girke",
    "home.forYou": "Don Kai",
    "home.trending": "Girke-girke masu shahara",
    "locale.hint": "Harshen UI (beta)",
  },
  zu: {
    "nav.recipes": "Izindlela zokupheka",
    "nav.pantry": "Indawo yokugcina",
    "nav.passport": "Ipasipoti",
    "nav.challenges": "Izinselelo",
    "cta.startCooking": "Qala ukupheka",
    "cta.jumpToRecipe": "Yiya kwiresiphi",
    "home.forYou": "Okukhethelwe Wena",
    "home.trending": "Izindlela ezithandwayo",
    "locale.hint": "Ulimi lwe-UI (beta)",
  },
  am: {
    "nav.recipes": "ምግቦች",
    "nav.pantry": "ማከማቻ",
    "nav.passport": "ፓስፖርት",
    "nav.challenges": "ፈተናዎች",
    "cta.startCooking": "ማብሰል ጀምር",
    "cta.jumpToRecipe": "ወደ ምግብ ሂድ",
    "home.forYou": "ለእርስዎ",
    "home.trending": "ታዋቂ ምግቦች",
    "locale.hint": "የበይነገጽ ቋንቋ (ቤታ)",
  },
};

const STORAGE_KEY = "lq_ui_locale";

export function isUiLocale(value: string): value is UiLocale {
  return (UI_LOCALES as readonly string[]).includes(value);
}

export function getStoredUiLocale(): UiLocale {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && isUiLocale(raw)) return raw;
  } catch {
    /* ignore */
  }
  return "en";
}

export function setStoredUiLocale(locale: UiLocale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
    window.dispatchEvent(new CustomEvent("ladhaquest:ui-locale", { detail: locale }));
  } catch {
    /* ignore */
  }
}

export function t(key: UiKey, locale?: UiLocale): string {
  const loc = locale || (typeof window !== "undefined" ? getStoredUiLocale() : "en");
  return STRINGS[loc]?.[key] || STRINGS.en[key] || key;
}
