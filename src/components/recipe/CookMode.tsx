import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ListChecks,
  Repeat,
  Timer,
  Pause,
  Play,
  RotateCcw,
  ChefHat,
  Sparkles,
  Minus,
  Plus,
  ArrowRight,
  Volume2,
  VolumeX,
  Eye,
  Lightbulb,
  Star,
  ShoppingCart,
  AlertTriangle,
  Thermometer,
} from "lucide-react";
import {
  prepareIngredientLine,
  ingredientToText,
  type UnitSystem,
} from "@/lib/recipeUnits";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { IngredientValue, StepValue } from "@/types/content";
import { bestCookSubstitutionPrompt } from "@/lib/substitutionGraph";
import { resolveMarketId, type MarketId } from "@/lib/localMarket";
import { track, EVENTS } from "@/lib/analytics";
import { formatCookTimer } from "@/lib/cookModeHelpers";
import { buildCookSteps, type StepMediaMap } from "@/lib/cookStepModel";
import { awardPassportStamp, submitQuickCookRating } from "@/lib/cookCompletion";
import { supabase } from "@/integrations/supabase/client";
import type { InferredEquipment } from "@/lib/inferRecipeEquipment";
import { useToast } from "@/components/ui/use-toast";

type Phase = "mise" | "transition" | "cook" | "done";

type PinnedTimer = {
  id: string;
  label: string;
  left: number;
  running: boolean;
  stepNumber: number;
};

interface CookModeProps {
  recipeName: string;
  steps: StepValue[] | null;
  ingredients?: IngredientValue[] | null;
  equipment?: InferredEquipment[] | null;
  prepTasks?: string[] | null;
  multiplier?: number;
  baseServings?: number;
  startIndex?: number;
  country?: string;
  marketId?: MarketId;
  recipeId?: string | null;
  dishId?: string | null;
  regionId?: string | null;
  stepMedia?: StepMediaMap;
  onClose: (lastIndex: number) => void;
}

/**
 * Phase-2 guided cook mode — distraction-free card deck
 * (SideChef / NYT Cooking / LadhaQuest mobile-cooking-page-v1).
 */
export const CookMode = ({
  recipeName,
  steps,
  ingredients,
  equipment,
  prepTasks,
  multiplier: multiplierProp = 1,
  baseServings = 4,
  startIndex = 0,
  country,
  marketId: marketProp,
  recipeId,
  dishId,
  regionId,
  stepMedia,
  onClose,
}: CookModeProps) => {
  const { toast } = useToast();
  const [phase, setPhase] = useState<Phase>(startIndex > 0 ? "cook" : "mise");
  const [index, setIndex] = useState(0);
  const [doneSteps, setDoneSteps] = useState<Set<number>>(() => new Set());
  const checklistKey = recipeId ? `lq-cook-checklist:${recipeId}` : null;
  const [gathered, setGathered] = useState<Set<number>>(() => new Set());
  const [equipmentReady, setEquipmentReady] = useState<Set<number>>(() => new Set());
  const [prepReady, setPrepReady] = useState<Set<number>>(() => new Set());
  const [showMissingOnly, setShowMissingOnly] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [transitionProgress, setTransitionProgress] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [localMult, setLocalMult] = useState(() =>
    Math.min(4, Math.max(0.5, multiplierProp || 1))
  );
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("original");
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, string>>({});
  const [timerLeft, setTimerLeft] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [pinnedTimers, setPinnedTimers] = useState<PinnedTimer[]>([]);
  const [voiceOn, setVoiceOn] = useState(false);
  const [quickRating, setQuickRating] = useState(0);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingMsg, setRatingMsg] = useState<string | null>(null);
  const [stampMsg, setStampMsg] = useState<string | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const touch = useRef<{ x: number; y: number; y0: number } | null>(null);
  const stepEnteredAt = useRef<number>(Date.now());
  const marketId = marketProp || resolveMarketId(country);
  const equipmentList = useMemo(() => (Array.isArray(equipment) ? equipment : []), [equipment]);
  const prepTaskList = useMemo(
    () => (Array.isArray(prepTasks) ? prepTasks.filter(Boolean) : []),
    [prepTasks]
  );

  const cookSteps = useMemo(
    () =>
      buildCookSteps({
        steps,
        ingredients,
        multiplier: localMult,
        stepMedia,
      }),
    [steps, ingredients, localMult, stepMedia]
  );

  useEffect(() => {
    setIndex(Math.min(startIndex, Math.max(0, cookSteps.length - 1)));
  }, [startIndex, cookSteps.length]);

  const current = cookSteps[index];
  const servingsNow = Math.max(1, Math.round(baseServings * localMult));

  const ingredientMeta = useMemo(() => {
    if (!Array.isArray(ingredients) || !ingredients.length) return [];
    return ingredients.map((ing) => {
      const raw = ingredientToText(ing);
      const hit = bestCookSubstitutionPrompt(raw, { regionHint: country, marketId });
      return {
        display: prepareIngredientLine(ing, localMult, unitSystem),
        raw,
        prompt: hit?.cookAdjustment?.prompt || hit?.cookHint || null,
        substitute: hit?.name || null,
      };
    });
  }, [ingredients, localMult, unitSystem, country, marketId]);

  useEffect(() => {
    if (!checklistKey || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(checklistKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        gathered?: number[];
        equipmentReady?: number[];
        prepReady?: number[];
        unitSystem?: UnitSystem;
      };
      if (Array.isArray(parsed.gathered)) setGathered(new Set(parsed.gathered));
      if (Array.isArray(parsed.equipmentReady)) setEquipmentReady(new Set(parsed.equipmentReady));
      if (Array.isArray(parsed.prepReady)) setPrepReady(new Set(parsed.prepReady));
      if (parsed.unitSystem) setUnitSystem(parsed.unitSystem);
    } catch {
      /* ignore corrupt checklist */
    }
  }, [checklistKey]);

  useEffect(() => {
    if (!checklistKey || typeof window === "undefined") return;
    try {
      localStorage.setItem(
        checklistKey,
        JSON.stringify({
          gathered: [...gathered],
          equipmentReady: [...equipmentReady],
          prepReady: [...prepReady],
          unitSystem,
        })
      );
    } catch {
      /* quota / private mode */
    }
  }, [checklistKey, gathered, equipmentReady, prepReady, unitSystem]);

  useEffect(() => {
    track(EVENTS.COOK_MODE_STARTED, {
      recipeName,
      stepCount: cookSteps.length,
      ingredientCount: ingredientMeta.length,
      servings_selected: servingsNow,
    });

    const request = async () => {
      try {
        if (navigator.wakeLock?.request && document.visibilityState === "visible") {
          wakeLock.current = await navigator.wakeLock.request("screen");
        }
      } catch {
        /* older iOS — cook mode still works */
      }
    };
    void request();
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVisible);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      document.body.style.overflow = previousOverflow;
      try {
        wakeLock.current?.release?.();
      } catch {
        /* noop */
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        /* noop */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakStep = useCallback(
    (stepIndex: number) => {
      const step = cookSteps[stepIndex];
      if (!step || typeof window === "undefined" || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const text = [step.title, step.instruction, step.sensoryCue ? `Look and smell for: ${step.sensoryCue}` : ""]
        .filter(Boolean)
        .join(". ");
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    },
    [cookSteps]
  );

  const go = useCallback(
    (next: number) => {
      // Pin running step timer when leaving the step
      if (timerRunning && timerLeft !== null && timerLeft > 0 && current) {
        setPinnedTimers((prev) => {
          const without = prev.filter((t) => t.stepNumber !== current.stepNumber);
          return [
            ...without,
            {
              id: `step-${current.stepNumber}-${Date.now()}`,
              label: current.timerLabel || `Step ${current.stepNumber}`,
              left: timerLeft,
              running: true,
              stepNumber: current.stepNumber,
            },
          ];
        });
      }

      const durationSec = Math.round((Date.now() - stepEnteredAt.current) / 1000);
      track(EVENTS.COOK_MODE_STEP_COMPLETED, {
        step_number: index + 1,
        duration_seconds: durationSec,
        completion_percentage: cookSteps.length
          ? Math.round(((doneSteps.size + (doneSteps.has(index) ? 0 : 1)) / cookSteps.length) * 100)
          : 0,
      });

      const clamped = Math.max(0, Math.min(next, Math.max(0, cookSteps.length - 1)));
      setIndex(clamped);
      setPanelOpen(false);
      setTipOpen(false);
      setTimerRunning(false);
      setTimerLeft(cookSteps[clamped]?.timerSeconds ?? null);
      stepEnteredAt.current = Date.now();
      if (voiceOn) speakStep(clamped);
    },
    [
      timerRunning,
      timerLeft,
      current,
      index,
      cookSteps,
      doneSteps,
      voiceOn,
      speakStep,
    ]
  );

  useEffect(() => {
    if (phase !== "cook") return;
    setTimerLeft(cookSteps[index]?.timerSeconds ?? null);
    setTimerRunning(false);
    stepEnteredAt.current = Date.now();
    if (voiceOn) speakStep(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- enter/index change only
  }, [phase, index]);

  // Active step timer tick
  useEffect(() => {
    if (!timerRunning || timerLeft === null) return;
    if (timerLeft <= 0) {
      setTimerRunning(false);
      try {
        if ("vibrate" in navigator) navigator.vibrate?.([300, 150, 300]);
      } catch {
        /* noop */
      }
      return;
    }
    const id = window.setTimeout(() => setTimerLeft((t) => (t === null ? t : t - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [timerRunning, timerLeft]);

  // Pinned background timers
  useEffect(() => {
    if (!pinnedTimers.some((t) => t.running && t.left > 0)) return;
    const id = window.setTimeout(() => {
      setPinnedTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.left <= 0) return t;
          const left = t.left - 1;
          if (left <= 0) {
            try {
              if ("vibrate" in navigator) navigator.vibrate?.([300, 150, 300]);
            } catch {
              /* noop */
            }
            return { ...t, left: 0, running: false };
          }
          return { ...t, left };
        })
      );
    }, 1000);
    return () => window.clearTimeout(id);
  }, [pinnedTimers]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(index);
      if (phase !== "cook") return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, index, onClose, go]);

  const markStepDone = (i: number) => {
    setDoneSteps((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const finishCook = async () => {
    if (current && !doneSteps.has(index)) markStepDone(index);
    track(EVENTS.COOK_MODE_COMPLETED, {
      recipeName,
      stepCount: cookSteps.length,
      completedSteps: doneSteps.size + (doneSteps.has(index) ? 0 : 1),
    });
    track(EVENTS.COMPLETE_DISH, { recipeName, recipeId, dishId });
    if (recipeId) {
      const started = stepEnteredAt.current;
      const durationSec =
        started > 0 ? Math.max(0, Math.round((Date.now() - started) / 1000)) : null;
      void supabase
        .rpc("record_cook", {
          p_recipe: recipeId,
          p_duration_seconds: durationSec,
          p_completion: 1,
        })
        .then(({ error }) => {
          if (error) console.warn("[cook] record_cook", error.message);
        });
    }
    setPhase("done");
    const stamp = await awardPassportStamp({ dishId, regionId });
    if (stamp.ok) setStampMsg("Passport stamp earned for this dish.");
    else if (stamp.reason === "auth") setStampMsg("Sign in next time to collect passport stamps.");
  };

  const requiredEquipmentIndexes = equipmentList
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => item.required !== false)
    .map(({ i }) => i);
  const prepTotal =
    ingredientMeta.length + requiredEquipmentIndexes.length + prepTaskList.length;
  const prepDone =
    gathered.size +
    requiredEquipmentIndexes.filter((i) => equipmentReady.has(i)).length +
    prepReady.size;
  const prepProgress = prepTotal > 0 ? (prepDone / prepTotal) * 100 : 100;
  const ingredientsComplete =
    ingredientMeta.length === 0 || gathered.size >= ingredientMeta.length;
  const equipmentComplete =
    requiredEquipmentIndexes.length === 0 ||
    requiredEquipmentIndexes.every((i) => equipmentReady.has(i));
  const tasksComplete =
    prepTaskList.length === 0 || prepReady.size >= prepTaskList.length;
  const checklistComplete = ingredientsComplete && equipmentComplete && tasksComplete;
  const progress =
    phase === "mise"
      ? Math.max(4, Math.min(92, prepProgress))
      : phase === "transition"
        ? 94 + transitionProgress * 0.04
        : phase === "done"
          ? 100
          : cookSteps.length
            ? ((index + 1) / cookSteps.length) * 100
            : 0;
  const atEnd = cookSteps.length === 0 || index >= cookSteps.length - 1;
  const gatheredCount = gathered.size;
  const allGathered = ingredientsComplete;
  const missingIngredientIndexes = ingredientMeta
    .map((_, i) => i)
    .filter((i) => !gathered.has(i));
  const missingCount = missingIngredientIndexes.length;

  const beginCooking = useCallback(() => {
    setPhase("transition");
    setTransitionProgress(0);
    track(EVENTS.COOK_MODE_STARTED, {
      recipeName,
      from: "prep_transition",
      prep_complete: checklistComplete,
    });
  }, [recipeName, checklistComplete]);

  useEffect(() => {
    if (phase !== "transition") return;
    setTransitionProgress(0);
    const started = Date.now();
    const id = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / 1400) * 100);
      setTransitionProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        setPhase("cook");
        setIndex(0);
        setTimerLeft(cookSteps[0]?.timerSeconds ?? null);
        if (voiceOn) speakStep(0);
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [phase, cookSteps, voiceOn, speakStep]);

  const addMissingToCart = async () => {
    if (missingCount === 0) return;
    setCartBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Sign in to add missing ingredients to your shopping list.",
          variant: "destructive",
        });
        return;
      }
      const rows = missingIngredientIndexes.map((i) => ({
        ingredient_name: ingredientMeta[i]?.display || `Ingredient ${i + 1}`,
        user_id: user.id,
        recipe_id: recipeId || null,
      }));
      const { error } = await supabase.from("shopping_list_items").insert(rows);
      if (error) throw error;
      toast({
        title: "Added to cart",
        description: `${rows.length} missing ingredient${rows.length === 1 ? "" : "s"} added to your shopping list.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Couldn’t add to cart",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setCartBusy(false);
    }
  };

  const onEdgeNav = (clientX: number, width: number) => {
    if (phase !== "cook") return;
    if (clientX < width * 0.18) go(index - 1);
    else if (clientX > width * 0.82) go(index + 1);
  };

  const renderIngredientRow = (
    meta: (typeof ingredientMeta)[number],
    i: number,
    opts?: { checkable?: boolean; emphasize?: boolean }
  ) => {
    const swapped = appliedSwaps[i];
    const checked = gathered.has(i);
    return (
      <li
        key={i}
        className={`rounded-xl border px-3 py-3 ${
          opts?.emphasize
            ? "border-primary/40 bg-primary/10"
            : checked
              ? "border-white/10 bg-white/5 opacity-70"
              : "border-white/15 bg-white/5"
        }`}
      >
        <div className="flex items-start gap-3">
          {opts?.checkable && (
            <Checkbox
              checked={checked}
              onCheckedChange={() =>
                setGathered((prev) => {
                  const next = new Set(prev);
                  if (next.has(i)) next.delete(i);
                  else next.add(i);
                  return next;
                })
              }
              className="mt-1 h-5 w-5 border-white/40 data-[state=checked]:bg-[hsl(18_85%_55%)]"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className={`text-base sm:text-lg ${checked ? "line-through text-white/45" : ""}`}>
              {swapped ? (
                <>
                  <span className="font-medium">{swapped}</span>
                  <span className="ml-2 text-sm line-through opacity-50">{meta.display}</span>
                </>
              ) : (
                meta.display
              )}
            </p>
            {meta.prompt && !swapped && (
              <p className="mt-1 text-xs text-amber-200/90">{meta.prompt}</p>
            )}
          </div>
          {meta.substitute && !swapped && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-10 shrink-0 border-white/20 bg-transparent"
              onClick={() => setAppliedSwaps((p) => ({ ...p, [i]: meta.substitute as string }))}
            >
              <Repeat className="mr-1 h-3.5 w-3.5" />
              Swap
            </Button>
          )}
        </div>
      </li>
    );
  };

  const ingredientsPanel = (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/50">
          <ListChecks className="h-4 w-4" /> Ingredients
        </h3>
        <div className="flex items-center gap-1 rounded-full border border-white/15 px-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-9 w-9 text-inherit"
            onClick={() => setLocalMult((m) => Math.max(0.25, Math.round((m - 0.25) * 100) / 100))}
            aria-label="Fewer servings"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="min-w-[3.5rem] text-center text-xs tabular-nums">{servingsNow} srv</span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-9 w-9 text-inherit"
            onClick={() => setLocalMult((m) => Math.min(6, Math.round((m + 0.25) * 100) / 100))}
            aria-label="More servings"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {ingredientMeta.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/20 p-4 text-sm text-white/55">
          No ingredient list yet — follow the method carefully.
        </p>
      ) : (
        <ul className="space-y-2 overflow-y-auto pb-4">
          {ingredientMeta.map((meta, i) =>
            renderIngredientRow(meta, i, {
              checkable: true,
              emphasize:
                phase === "cook" &&
                Boolean(current?.stepIngredientLabels.some((l) => l === meta.display)),
            })
          )}
        </ul>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex h-dvh flex-col bg-[hsl(25_22%_7%)] text-[hsl(35_30%_96%)]">
      <header className="flex items-center gap-2 border-b border-white/10 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:gap-3 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">
            {phase === "mise" && "Preparation Checklist"}
            {phase === "transition" && "Ready · Starting cook mode"}
            {phase === "cook" && `Step ${index + 1} of ${cookSteps.length || 1}`}
            {phase === "done" && "Dish complete"}
          </p>
          <h2 className="truncate text-base font-semibold sm:text-lg">{recipeName}</h2>
        </div>
        {(phase === "cook" || phase === "mise") && (
          <Button
            variant="outline"
            size="icon"
            className="h-12 w-12 border-white/15 bg-white/5 text-inherit"
            aria-label={voiceOn ? "Mute voice guidance" : "Enable voice"}
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (phase === "cook" && next) speakStep(index);
              else if (!next) window.speechSynthesis?.cancel();
            }}
          >
            {voiceOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </Button>
        )}
        {phase === "cook" && (
          <Button
            variant="outline"
            className="h-12 border-white/15 bg-white/5 px-3 text-inherit"
            onClick={() => setPanelOpen(true)}
          >
            <ListChecks className="h-5 w-5 sm:mr-2" />
            <span className="hidden sm:inline">Ingredients</span>
          </Button>
        )}
        <Button
          variant="outline"
          size="icon"
          className="h-12 w-12 border-white/15 bg-white/5 text-inherit"
          aria-label="Exit cook mode"
          onClick={() => onClose(index)}
        >
          <X className="h-5 w-5" />
        </Button>
      </header>

      <Progress value={progress} className="h-1 rounded-none bg-white/10 [&>div]:bg-[hsl(18_85%_55%)]" />

      {pinnedTimers.length > 0 && phase === "cook" && (
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 px-3 py-2">
          {pinnedTimers.map((t) => (
            <div
              key={t.id}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                t.left <= 0 ? "border-emerald-400/40 bg-emerald-500/15" : "border-white/15 bg-white/5"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span className="max-w-[7rem] truncate">{t.label}</span>
              <span className="tabular-nums font-semibold">{formatCookTimer(t.left)}</span>
              <button
                type="button"
                className="text-xs text-white/50"
                onClick={() => setPinnedTimers((p) => p.filter((x) => x.id !== t.id))}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {phase === "cook" && cookSteps.length > 1 && (
        <div className="flex gap-1 px-3 py-2.5">
          {cookSteps.map((s, i) => (
            <button
              key={s.stepNumber}
              type="button"
              aria-label={`Jump to step ${i + 1}`}
              onClick={() => go(i)}
              className={`h-3 min-h-[12px] flex-1 rounded-full transition-colors ${
                i === index
                  ? "bg-[hsl(18_85%_55%)]"
                  : doneSteps.has(i)
                    ? "bg-emerald-500/70"
                    : "bg-white/15"
              }`}
            />
          ))}
        </div>
      )}

      <div
        className="relative flex min-h-0 flex-1"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          touch.current = { x: t.clientX, y: t.clientY, y0: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touch.current.x;
          const dy = t.clientY - touch.current.y0;
          const start = touch.current;
          touch.current = null;
          // Pull down to exit
          if (dy > 110 && Math.abs(dx) < 60 && start.y0 < 96) {
            onClose(index);
            return;
          }
          if (phase !== "cook") return;
          if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy)) return;
          if (dx < 0) go(index + 1);
          else go(index - 1);
        }}
        onClick={(e) => {
          if (phase !== "cook") return;
          const target = e.target as HTMLElement;
          if (target.closest("button, a, input, [role='checkbox'], label")) return;
          onEdgeNav(e.clientX, window.innerWidth);
        }}
      >
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-8">
          <div className="mx-auto max-w-3xl">
            {phase === "mise" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <div className="mb-2 flex items-center gap-2 text-[hsl(18_85%_60%)]">
                    <ChefHat className="h-5 w-5" />
                    <span className="text-sm font-semibold uppercase tracking-wide">
                      Preparation Checklist
                    </span>
                  </div>
                  <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    Preparation Progress
                  </h3>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <Badge
                      variant="secondary"
                      className="border-white/10 bg-white/10 text-white/90"
                    >
                      {Math.round(prepProgress)}% Complete
                    </Badge>
                    <span className="text-sm text-white/45">
                      {prepDone}/{prepTotal || 0} checked
                    </span>
                  </div>
                  <Progress
                    value={prepProgress}
                    className="mt-3 h-2 bg-white/10 [&>div]:bg-[hsl(18_85%_55%)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-10 border-white/15 bg-white/5 text-inherit"
                    onClick={() => {
                      const next = !voiceOn;
                      setVoiceOn(next);
                      if (!next) window.speechSynthesis?.cancel();
                    }}
                  >
                    {voiceOn ? <Volume2 className="mr-2 h-4 w-4" /> : <VolumeX className="mr-2 h-4 w-4" />}
                    {voiceOn ? "Voice On" : "Voice Off"}
                  </Button>
                  <div className="flex items-center gap-1 rounded-full border border-white/15 px-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-inherit"
                      aria-label="Fewer servings"
                      onClick={() =>
                        setLocalMult((m) => Math.max(0.5, Math.round((m - 0.25) * 100) / 100))
                      }
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-[4.5rem] text-center text-sm tabular-nums">
                      {servingsNow} servings
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-inherit"
                      aria-label="More servings"
                      onClick={() =>
                        setLocalMult((m) => Math.min(4, Math.round((m + 0.25) * 100) / 100))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-10 border-white/15 bg-white/5 text-inherit"
                    onClick={() => setShowMissingOnly((v) => !v)}
                  >
                    {showMissingOnly ? "Show All" : "Show Missing Only"}
                  </Button>
                  {missingCount > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 border-white/15 bg-white/5 text-inherit"
                      disabled={cartBusy}
                      onClick={() => void addMissingToCart()}
                    >
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      Add Missing to Cart
                    </Button>
                  )}
                </div>

                <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-base font-semibold">
                      <ListChecks className="h-5 w-5 text-[hsl(18_85%_60%)]" />
                      Ingredients ({gatheredCount}/{ingredientMeta.length})
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <ToggleGroup
                        type="single"
                        size="sm"
                        value={unitSystem}
                        onValueChange={(v) => v && setUnitSystem(v as UnitSystem)}
                        aria-label="Unit system"
                        className="justify-start"
                      >
                        <ToggleGroupItem
                          value="original"
                          className="h-8 border border-white/15 bg-white/5 text-xs text-inherit data-[state=on]:bg-white/20"
                        >
                          Original
                        </ToggleGroupItem>
                        <ToggleGroupItem
                          value="metric"
                          className="h-8 border border-white/15 bg-white/5 text-xs text-inherit data-[state=on]:bg-white/20"
                        >
                          Metric
                        </ToggleGroupItem>
                        <ToggleGroupItem
                          value="us"
                          className="h-8 border border-white/15 bg-white/5 text-xs text-inherit data-[state=on]:bg-white/20"
                        >
                          US
                        </ToggleGroupItem>
                      </ToggleGroup>
                      {ingredientMeta.length > 0 && (
                        <Badge
                          className={
                            missingCount === 0
                              ? "bg-emerald-500/20 text-emerald-100"
                              : "bg-amber-500/20 text-amber-100"
                          }
                        >
                          {missingCount === 0 ? "All ready" : `${missingCount} Missing`}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-2">
                    {ingredientMeta.length === 0 ? (
                      <li className="rounded-xl border border-dashed border-white/20 p-5 text-white/55">
                        No ingredients listed — you can still run the method steps.
                      </li>
                    ) : (
                      ingredientMeta
                        .map((meta, i) => ({ meta, i }))
                        .filter(({ i }) => !showMissingOnly || !gathered.has(i))
                        .map(({ meta, i }) => renderIngredientRow(meta, i, { checkable: true }))
                    )}
                  </ul>
                </section>

                {equipmentList.length > 0 && (
                  <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <h4 className="mb-3 flex items-center gap-2 text-base font-semibold">
                      <Thermometer className="h-5 w-5 text-[hsl(18_85%_60%)]" />
                      Equipment ({equipmentReady.size}/{equipmentList.length})
                    </h4>
                    <ul className="space-y-2">
                      {equipmentList.map((item, i) => {
                        const checked = equipmentReady.has(i);
                        return (
                          <li
                            key={`${item.name}-${i}`}
                            className={`rounded-xl border px-3 py-3 ${
                              checked
                                ? "border-white/10 bg-white/5 opacity-70"
                                : "border-white/15 bg-white/5"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() =>
                                  setEquipmentReady((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(i)) next.delete(i);
                                    else next.add(i);
                                    return next;
                                  })
                                }
                                className="mt-1 h-5 w-5 border-white/40 data-[state=checked]:bg-[hsl(18_85%_55%)]"
                              />
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-base sm:text-lg ${
                                    checked ? "line-through text-white/45" : ""
                                  }`}
                                >
                                  {item.name}
                                  {item.required === false && (
                                    <span className="ml-2 text-xs text-white/40">optional</span>
                                  )}
                                </p>
                                {item.why && (
                                  <p className="mt-1 text-xs text-white/45">{item.why}</p>
                                )}
                              </div>
                              {!checked && (
                                <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-300/80" />
                              )}
                              {checked && (
                                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {prepTaskList.length > 0 && (
                  <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <h4 className="mb-3 flex items-center gap-2 text-base font-semibold">
                      <Lightbulb className="h-5 w-5 text-[hsl(18_85%_60%)]" />
                      Prep tasks ({prepReady.size}/{prepTaskList.length})
                    </h4>
                    <ul className="space-y-2">
                      {prepTaskList.map((task, i) => {
                        const checked = prepReady.has(i);
                        return (
                          <li
                            key={`prep-${i}`}
                            className={`rounded-xl border px-3 py-3 ${
                              checked
                                ? "border-white/10 bg-white/5 opacity-70"
                                : "border-white/15 bg-white/5"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() =>
                                  setPrepReady((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(i)) next.delete(i);
                                    else next.add(i);
                                    return next;
                                  })
                                }
                                className="mt-1 h-5 w-5 border-white/40 data-[state=checked]:bg-[hsl(18_85%_55%)]"
                              />
                              <p
                                className={`flex-1 text-base sm:text-lg ${
                                  checked ? "line-through text-white/45" : ""
                                }`}
                              >
                                {task}
                              </p>
                              {checked ? (
                                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {checklistComplete ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="font-semibold text-emerald-50">Ready to cook</p>
                      <p className="mt-1 text-sm text-emerald-100/80">
                        Prep is complete. Tap below to transition into guided cooking steps.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/55">
                    Check ingredients, equipment, and prep tasks — then we’ll transition you into cooking.
                  </div>
                )}
              </div>
            )}

            {phase === "transition" && (
              <div className="flex min-h-[55vh] flex-col items-center justify-center px-4 text-center">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[hsl(18_85%_55%)]/40 bg-[hsl(18_85%_55%)]/15">
                  <ChefHat className="h-10 w-10 text-[hsl(18_85%_60%)]" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(18_85%_60%)]">
                  Transition
                </p>
                <h3 className="mt-2 text-3xl font-semibold tracking-tight">Kitchen ready</h3>
                <p className="mt-3 max-w-md text-white/65">
                  Ingredients checked. Moving into step-by-step cooking for {recipeName}.
                </p>
                <div className="mt-8 w-full max-w-sm">
                  <Progress
                    value={transitionProgress}
                    className="h-2 bg-white/10 [&>div]:bg-[hsl(18_85%_55%)]"
                  />
                  <p className="mt-2 text-xs text-white/45">Starting cook mode…</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-6 h-11 border-white/15 bg-white/5 text-inherit"
                  onClick={() => {
                    setPhase("cook");
                    setIndex(0);
                    setTimerLeft(cookSteps[0]?.timerSeconds ?? null);
                  }}
                >
                  Skip wait · start now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}

            {phase === "cook" && current && (
              <article className="space-y-4">
                {current.mediaUrl ? (
                  <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                    <div className="aspect-video max-h-[34vh]">
                      <img
                        src={current.mediaUrl}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </div>
                ) : null}

                {current.phaseLabel && (
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(18_85%_60%)]">
                    {current.phaseLabel}
                  </p>
                )}
                <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{current.title}</h3>
                <p
                  className={`leading-relaxed text-white/95 ${
                    current.mediaUrl ? "text-[1.15rem] sm:text-xl" : "text-[1.35rem] sm:text-[1.65rem]"
                  }`}
                  style={{ lineHeight: 1.5 }}
                >
                  {current.instruction}
                </p>

                {current.stepIngredientLabels.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {current.stepIngredientLabels.map((label) => (
                      <span
                        key={label}
                        className="shrink-0 rounded-full border border-[hsl(18_85%_55%)]/35 bg-[hsl(18_85%_55%)]/15 px-3 py-2 text-sm"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}

                {current.heat && (
                  <p className="text-sm text-white/55">
                    <span className="font-medium text-white/80">Heat: </span>
                    {current.heat}
                  </p>
                )}

                {current.sensoryCue && (
                  <div className="flex gap-3 rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4">
                    <Eye className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-sky-200/80">
                        Look & smell for
                      </p>
                      <p className="mt-1 text-sm sm:text-base text-sky-50/95">{current.sensoryCue}</p>
                    </div>
                  </div>
                )}

                {current.checkpoint && (
                  <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/80">
                      Checkpoint
                    </p>
                    <p className="mt-1 text-emerald-50/95">{current.checkpoint}</p>
                  </div>
                )}

                {current.commonMistake && (
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-200/80">
                      Common mistake
                    </p>
                    <p className="mt-1 text-amber-50/95">{current.commonMistake}</p>
                  </div>
                )}

                {current.proTip && (
                  <div className="rounded-2xl border border-white/10 bg-white/5">
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium"
                      onClick={() => setTipOpen((v) => !v)}
                    >
                      <Lightbulb className="h-4 w-4 text-amber-300" />
                      Chef / cultural tip
                      <span className="ml-auto text-white/40">{tipOpen ? "Hide" : "Show"}</span>
                    </button>
                    {tipOpen && (
                      <p className="border-t border-white/10 px-4 py-3 text-sm text-white/75">
                        {current.proTip}
                      </p>
                    )}
                  </div>
                )}

                {(current.timerSeconds || timerLeft !== null) && (
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <Timer className="h-6 w-6 text-[hsl(18_85%_60%)]" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-white/45">
                        {current.timerLabel || "Timer"}
                      </p>
                      <p className="text-3xl font-semibold tabular-nums">
                        {formatCookTimer(timerLeft ?? current.timerSeconds ?? 0)}
                      </p>
                    </div>
                    <Button
                      className="h-12 bg-[hsl(18_85%_55%)] text-white hover:bg-[hsl(18_85%_48%)]"
                      onClick={() => {
                        if (timerRunning) setTimerRunning(false);
                        else {
                          if (timerLeft === null) setTimerLeft(current.timerSeconds || 0);
                          setTimerRunning(true);
                        }
                      }}
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="mr-1.5 h-4 w-4" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="mr-1.5 h-4 w-4" /> Start timer
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      className="h-12 border-white/15 bg-transparent"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerLeft(current.timerSeconds || 0);
                      }}
                    >
                      <RotateCcw className="mr-1.5 h-4 w-4" /> Reset
                    </Button>
                  </div>
                )}

                <Button
                  className={`h-12 ${
                    doneSteps.has(index)
                      ? "bg-emerald-600 text-white hover:bg-emerald-600"
                      : "border-white/20 bg-white/10 text-inherit"
                  }`}
                  variant={doneSteps.has(index) ? "default" : "outline"}
                  onClick={() => markStepDone(index)}
                >
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                  {doneSteps.has(index) ? "Step marked done" : "Mark step done"}
                </Button>
              </article>
            )}

            {phase === "done" && (
              <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h3 className="text-3xl font-semibold tracking-tight">You finished the dish</h3>
                <p className="mt-2 max-w-md text-lg text-white/65">{recipeName} is ready to plate.</p>
                {stampMsg && <p className="mt-3 text-sm text-emerald-200/90">{stampMsg}</p>}

                <div className="mt-8 w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5">
                  <p className="mb-3 text-sm font-medium">Quick rating — I made this</p>
                  <div className="mb-3 flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`${n} stars`}
                        className="h-12 w-12"
                        onClick={() => setQuickRating(n)}
                      >
                        <Star
                          className={`mx-auto h-8 w-8 ${
                            n <= quickRating ? "fill-yellow-400 text-yellow-400" : "text-white/30"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  {ratingMsg && <p className="mb-2 text-xs text-white/60">{ratingMsg}</p>}
                  <Button
                    className="h-12 w-full bg-[hsl(18_85%_55%)] text-white"
                    disabled={!quickRating || ratingBusy || !recipeId}
                    onClick={async () => {
                      if (!recipeId) return;
                      setRatingBusy(true);
                      const res = await submitQuickCookRating({ recipeId, rating: quickRating });
                      setRatingBusy(false);
                      if (res.ok) setRatingMsg("Thanks — your rating is live.");
                      else if (res.reason === "auth")
                        setRatingMsg("Sign in to save your rating.");
                      else setRatingMsg("Couldn’t save rating — try the reviews section.");
                    }}
                  >
                    Submit rating
                  </Button>
                  {!recipeId && (
                    <p className="mt-2 text-xs text-white/45">Rating unavailable for this recipe record.</p>
                  )}
                  {ratingMsg?.includes("Sign in") && (
                    <Button asChild variant="link" className="mt-1 text-[hsl(18_85%_60%)]">
                      <Link to="/auth">Sign in</Link>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {phase === "cook" && (
          <aside className="hidden w-[22rem] shrink-0 border-l border-white/10 bg-black/30 p-4 lg:block">
            {ingredientsPanel}
          </aside>
        )}

        {panelOpen && phase === "cook" && (
          <div className="absolute inset-0 z-10 flex flex-col justify-end bg-black/60 lg:hidden">
            <button type="button" className="flex-1" aria-label="Close" onClick={() => setPanelOpen(false)} />
            <div className="max-h-[70vh] overflow-hidden rounded-t-2xl border border-white/10 bg-[hsl(25_18%_10%)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="mb-2 flex justify-center">
                <div className="h-1 w-10 rounded-full bg-white/25" />
              </div>
              {ingredientsPanel}
            </div>
          </div>
        )}
      </div>

      <footer className="border-t border-white/10 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
        {phase === "mise" && (
          <div className="mx-auto flex max-w-3xl flex-col gap-2">
            <div className="grid grid-cols-[32%_1fr] gap-3">
              <Button
                variant="outline"
                className="h-[52px] border-white/15 bg-transparent text-inherit"
                onClick={() => onClose(0)}
              >
                Exit
              </Button>
              <Button
                className="h-[52px] bg-[hsl(18_85%_55%)] text-white hover:bg-[hsl(18_85%_48%)] disabled:opacity-40"
                disabled={cookSteps.length === 0 || !checklistComplete}
                onClick={() => beginCooking()}
              >
                {cookSteps.length === 0
                  ? "No steps yet"
                  : checklistComplete
                    ? "Start cooking"
                    : "Finish checklist first"}
                {cookSteps.length > 0 && checklistComplete && (
                  <ArrowRight className="ml-2 h-5 w-5" />
                )}
              </Button>
            </div>
            {!checklistComplete && cookSteps.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                className="h-10 text-white/55 hover:text-white"
                onClick={() => beginCooking()}
              >
                Skip prep · go to cooking
              </Button>
            )}
          </div>
        )}
        {phase === "transition" && (
          <div className="mx-auto max-w-3xl">
            <Button
              className="h-[52px] w-full bg-[hsl(18_85%_55%)] text-white"
              onClick={() => {
                setPhase("cook");
                setIndex(0);
                setTimerLeft(cookSteps[0]?.timerSeconds ?? null);
              }}
            >
              Enter cooking steps
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        )}
        {phase === "cook" && (
          <div className="mx-auto grid max-w-3xl grid-cols-[32%_1fr] gap-3">
            <Button
              variant="outline"
              className="h-[52px] border-white/15 bg-transparent text-inherit"
              disabled={index === 0}
              onClick={() => go(index - 1)}
            >
              <ChevronLeft className="mr-1 h-5 w-5" />
              Previous
            </Button>
            <Button
              className="h-[52px] bg-[hsl(18_85%_55%)] text-base text-white hover:bg-[hsl(18_85%_48%)]"
              onClick={() => {
                if (!doneSteps.has(index)) markStepDone(index);
                if (atEnd) void finishCook();
                else go(index + 1);
              }}
            >
              {atEnd ? "Finish dish" : "Next step"}
              {!atEnd && <ChevronRight className="ml-1 h-5 w-5" />}
              {atEnd && <span className="ml-1">🎉</span>}
            </Button>
          </div>
        )}
        {phase === "done" && (
          <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="h-[52px] border-white/15 bg-transparent text-inherit"
              onClick={() => {
                setPhase("cook");
                go(Math.max(0, cookSteps.length - 1));
              }}
            >
              Back to last step
            </Button>
            <Button
              className="h-[52px] bg-[hsl(18_85%_55%)] text-white"
              onClick={() => onClose(Math.max(0, cookSteps.length - 1))}
            >
              Done — leave cook mode
            </Button>
          </div>
        )}
      </footer>
    </div>
  );
};

export default CookMode;
