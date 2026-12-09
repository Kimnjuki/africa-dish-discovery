import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUiLocale } from "@/hooks/useUiLocale";
import { UI_LOCALES, UI_LOCALE_LABELS, type UiLocale } from "@/lib/i18n/uiStrings";
import { track, EVENTS } from "@/lib/analytics";

/** Beta UI chrome language switcher (R5-4). Does not translate recipe content yet. */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useUiLocale();

  return (
    <div className={compact ? "w-[8.5rem]" : "w-[11rem]"} title={t("locale.hint")}>
      <Select
        value={locale}
        onValueChange={(v) => {
          const next = v as UiLocale;
          setLocale(next);
          track(EVENTS.UI_LOCALE_CHANGED, { locale: next });
        }}
      >
        <SelectTrigger aria-label={t("locale.hint")} className="h-9">
          <SelectValue placeholder={UI_LOCALE_LABELS.en} />
        </SelectTrigger>
        <SelectContent>
          {UI_LOCALES.map((code) => (
            <SelectItem key={code} value={code}>
              {UI_LOCALE_LABELS[code]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
