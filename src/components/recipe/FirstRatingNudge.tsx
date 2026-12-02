import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, ChefHat, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OPEN_REVIEW_FORM_KEY, RATE_NUDGE_DISMISS_PREFIX } from "@/lib/firstRatingsPriority";
import { track, EVENTS } from "@/lib/analytics";

type Props = {
  recipeId: string;
  recipeName: string;
  recipeSlug?: string | null;
  hasRatings: boolean;
  /** Open the post-cook dialog (set after cook mode finishes). */
  openAfterCook: boolean;
  onOpenAfterCookHandled: () => void;
};

function dismissedKey(recipeId: string) {
  return `${RATE_NUDGE_DISMISS_PREFIX}${recipeId}`;
}

function isBannerDismissed(recipeId: string) {
  try {
    return localStorage.getItem(dismissedKey(recipeId)) === "1";
  } catch {
    return false;
  }
}

function dismissBanner(recipeId: string) {
  try {
    localStorage.setItem(dismissedKey(recipeId), "1");
  } catch {
    /* ignore */
  }
}

function goRate(recipeId: string, source: string) {
  try {
    sessionStorage.setItem(OPEN_REVIEW_FORM_KEY, recipeId);
  } catch {
    /* ignore */
  }
  track(EVENTS.FIRST_RATING_PROMPT_CLICKED, { recipeId, source });
  const el = document.getElementById("reviews");
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.dispatchEvent(new CustomEvent("ladhaquest:open-review-form", { detail: { recipeId } }));
}

/** Post-cook dialog + dismissible banner when a recipe still has zero community ratings. */
export function FirstRatingNudge({
  recipeId,
  recipeName,
  recipeSlug,
  hasRatings,
  openAfterCook,
  onOpenAfterCookHandled,
}: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bannerHidden, setBannerHidden] = useState(() => isBannerDismissed(recipeId));

  useEffect(() => {
    setBannerHidden(isBannerDismissed(recipeId));
  }, [recipeId]);

  useEffect(() => {
    if (!openAfterCook) return;
    if (hasRatings) {
      onOpenAfterCookHandled();
      return;
    }
    setDialogOpen(true);
    track(EVENTS.FIRST_RATING_PROMPT_SHOWN, { recipeId, source: "post_cook", slug: recipeSlug });
    onOpenAfterCookHandled();
  }, [openAfterCook, hasRatings, recipeId, recipeSlug, onOpenAfterCookHandled]);

  if (hasRatings) return null;

  const showBanner = !bannerHidden;

  return (
    <>
      {showBanner && (
        <div
          className="mb-6 flex flex-col gap-3 rounded-lg border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between"
          role="status"
        >
          <div className="flex gap-3">
            <ChefHat className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Be the first cook to rate “{recipeName}”</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Honest “I made this” stars help the next cook — and unlock recipe rich results. We never invent
                ratings.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="hero" size="sm" onClick={() => goRate(recipeId, "banner")}>
              <Star className="mr-1.5 h-4 w-4" />
              Rate this recipe
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label="Dismiss rating prompt"
              onClick={() => {
                dismissBanner(recipeId);
                setBannerHidden(true);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Did you cook {recipeName}?</DialogTitle>
            <DialogDescription>
              Leave a real star rating if you made it. Guest scores aren’t accepted — sign in so reviews stay
              honest.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              variant="hero"
              className="w-full"
              onClick={() => {
                setDialogOpen(false);
                goRate(recipeId, "post_cook_dialog");
              }}
            >
              <Star className="mr-2 h-4 w-4" />
              I made this — rate it
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth">Sign in to rate</Link>
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setDialogOpen(false)}>
              Not now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
