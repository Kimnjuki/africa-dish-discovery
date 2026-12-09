import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ChefHat } from "lucide-react";
import { track, EVENTS } from "@/lib/analytics";

const STEPS = [
  "Open a featured starter recipe",
  "Tap Start cooking and finish the steps",
  "Rate the dish and earn a passport stamp",
];

/** Lightweight guided first-cook funnel (R-1). */
export function FirstCookGuide() {
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="flex items-center gap-2 font-semibold">
            <ChefHat className="h-5 w-5 text-primary" />
            Your first cook
          </p>
          <ol className="space-y-1 text-sm text-muted-foreground">
            {STEPS.map((step) => (
              <li key={step} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            asChild
            onClick={() => track(EVENTS.FIRST_COOK_GUIDE_CLICK, { target: "jollof" })}
          >
            <Link to="/recipe/jollof-rice-nigeria">Cook jollof</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            onClick={() => track(EVENTS.FIRST_COOK_GUIDE_CLICK, { target: "challenges" })}
          >
            <Link to="/challenges">See challenges</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
