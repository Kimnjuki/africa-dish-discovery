import { Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Phase-1 sticky bottom CTA — mobile thumb zone. */
export function MobileCookCtaBar({
  onStart,
  disabled,
}: {
  onStart: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <Button
        variant="hero"
        className="h-14 w-full flex-col gap-0.5 hover:scale-100"
        onClick={onStart}
        disabled={disabled}
      >
        <span className="flex items-center text-base font-semibold">
          <Utensils className="mr-2 h-4 w-4" />
          Start Cooking
        </span>
        <span className="text-[11px] font-normal opacity-90">Step-by-step · Screen stays on</span>
      </Button>
    </div>
  );
}
