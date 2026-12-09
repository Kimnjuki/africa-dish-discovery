import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Languages } from "lucide-react";
import { useUiLocale } from "@/hooks/useUiLocale";
import { UI_LOCALES, UI_LOCALE_LABELS, type UiLocale } from "@/lib/i18n/uiStrings";
import { track, EVENTS } from "@/lib/analytics";

type Props = {
  /** Full-width select for menus / mobile. */
  compact?: boolean;
  /** Icon-only trigger for the top bar. */
  iconOnly?: boolean;
};

/** Beta UI chrome language switcher (R5-4). Does not translate recipe content yet. */
export function LanguageSwitcher({ compact = false, iconOnly = false }: Props) {
  const { locale, setLocale, t } = useUiLocale();

  const choose = (next: UiLocale) => {
    setLocale(next);
    track(EVENTS.UI_LOCALE_CHANGED, { locale: next });
  };

  if (iconOnly) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9"
            aria-label={t("locale.hint")}
            title={t("locale.hint")}
          >
            <Languages className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>{t("locale.hint")}</DropdownMenuLabel>
          {UI_LOCALES.map((code) => (
            <DropdownMenuItem
              key={code}
              onClick={() => choose(code)}
              className={locale === code ? "bg-primary/10 font-medium" : undefined}
            >
              {UI_LOCALE_LABELS[code]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className={compact ? "w-[8.5rem]" : "w-full min-w-[10rem]"} title={t("locale.hint")}>
      <Select value={locale} onValueChange={(v) => choose(v as UiLocale)}>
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
