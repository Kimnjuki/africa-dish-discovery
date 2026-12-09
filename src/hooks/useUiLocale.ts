import { useEffect, useState } from "react";
import {
  getStoredUiLocale,
  setStoredUiLocale,
  t as translate,
  type UiLocale,
} from "@/lib/i18n/uiStrings";

export function useUiLocale() {
  const [locale, setLocaleState] = useState<UiLocale>(() =>
    typeof window !== "undefined" ? getStoredUiLocale() : "en"
  );

  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<UiLocale>).detail;
      if (next) setLocaleState(next);
    };
    window.addEventListener("ladhaquest:ui-locale", onChange);
    return () => window.removeEventListener("ladhaquest:ui-locale", onChange);
  }, []);

  const setLocale = (next: UiLocale) => {
    setStoredUiLocale(next);
    setLocaleState(next);
  };

  const t = (key: Parameters<typeof translate>[0]) => translate(key, locale);

  return { locale, setLocale, t };
}
