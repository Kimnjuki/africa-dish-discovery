import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { UpdatedDate } from "@/components/seo/ContentDates";
import { recipeModifiedDate } from "@/lib/recipeModifiedDate.mjs";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { RecipeSchema } from "@/components/seo/RecipeSchema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import { RecipeShopLinks } from "@/components/recipe/RecipeShopLinks";
import { NutritionBadge } from "@/components/NutritionBadge";
import { PrintRecipeButton } from "@/components/PrintRecipeButton";
import { CookMode } from "@/components/recipe/CookMode";
import { MobileCookCtaBar } from "@/components/recipe/MobileCookCtaBar";
import { RecipeMobilePrepTabs } from "@/components/recipe/RecipeMobilePrepTabs";
import { FirstRatingNudge } from "@/components/recipe/FirstRatingNudge";
import { RecipeTrustNotice } from "@/components/recipe/RecipeTrustNotice";
import { RecipeRecordStatus } from "@/components/recipe/RecipeRecordStatus";
import { LocalNameToggle, usePreferLocalNames } from "@/components/recipe/LocalNameToggle";
import { RecipeProvenance } from "@/components/recipe/RecipeProvenance";
import { SourceCitations } from "@/components/cultural/SourceCitations";
import { RecipeReviews } from "@/components/RecipeReviews";
import { AdSenseSlot } from "@/components/ads/AdSenseSlot";
import { recipeAllowsAds } from "@/lib/adsenseEligibility";
import { SaveButton } from "@/components/SaveButton";
import { RecipeBoxSave } from "@/components/recipe/RecipeBoxSave";
import type { StepMediaMap } from "@/lib/cookStepModel";
import { getDishCookingPage } from "@/content/dishCooking";
import {
  dishCookingIngredients,
  dishCookingSteps,
} from "@/lib/dishCookingAdapter";
import { resolveDishCookingPage, resolveCookSteps } from "@/lib/dishCookingFromRecipe";
import { DishCookingGuideSections } from "@/components/recipe/DishCookingGuideSections";
import { getCountryFlag } from "@/utils/countryFlags";
import { itemText, toList, toSlug } from "@/lib/recipeText";
import {
  fetchRecipeSteps,
  normalizeStepsForCookMode,
  recipeStepsToStepValues,
  type RecipeStepRow,
} from "@/lib/recipeSteps";
import { countryPath } from "@/lib/countryCanonical";
import { resolveRecipeSeo, toCanonicalUrl } from "@/lib/recipeSeoOverrides";
import { toAbsoluteImageUrl } from "@/lib/recipeSchemaImages";
import { getRecipeSeoEnrichment } from "@/lib/recipeSeoEnrichment";
import { isAfricanRecipe } from "@/lib/africaFilter";
import { isCookbookDerived } from "@/lib/content-rights";
import { isIndexHeld } from "@/lib/indexHolds.mjs";
import { shouldNoIndexRecipe } from "@/lib/recipe-lifecycle";
import { publishGateBlocks } from "@/lib/indexGate";
import { cookMinutes, prepMinutes, totalMinutes } from "@/lib/recipe-time";
import {
  canonicalRecipeSlug,
  isEgyptMinaSlug,
  recipeAliasRedirectTarget,
  recipeStorageSlug,
} from "@/lib/recipeSlugAliases.mjs";
import { canonicalizeInternalHref } from "@/lib/publicInternalHref.mjs";
import { ILLUSTRATION_LABEL, isRecipeIllustration, recipePhotoCredit } from "@/lib/recipePhotoCredits.mjs";
import { readInitialRecipe } from "@/lib/initialRecipe.mjs";
import { isCulturalNote } from "@/lib/culturalNotePages.mjs";
import { CulturalNotePage } from "@/components/recipe/CulturalNotePage";
import { RecipeSeoEnrichmentBlock } from "@/components/seo/RecipeSeoEnrichment";
import { RecipeDirectAnswer } from "@/components/recipe/RecipeDirectAnswer";
import { RecipeSubstitutionsSummary } from "@/components/recipe/RecipeSubstitutionsSummary";
import { IngredientChecklist } from "@/components/recipe/IngredientChecklist";
import { useUiLocale } from "@/hooks/useUiLocale";
import { RecipeVideoEmbed } from "@/components/recipe/RecipeVideoEmbed";
import { FaqSchema } from "@/components/seo/FaqSchema";
import { buildDefaultRecipeFaqs } from "@/lib/defaultRecipeFaqs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Clock, Users, ChefHat, Utensils, Lightbulb, Globe2, Minus, Plus, HelpCircle, ShieldCheck } from "lucide-react";
import { verificationLabel } from "@/lib/verificationLabel";
import { withParsedRecipeFields, type CookableRecipe } from "@/types/content";
import { cacheRecipe, getCachedRecipes, isBrowserOffline } from "@/lib/offlineStore";
import { trackRecipeView } from "@/lib/recentlyViewed";
import { useDataSaver } from "@/hooks/useDataSaver";
import { track, EVENTS } from "@/lib/analytics";
import {
  SEO_TITLE_EXPERIMENT_ID,
  seoTitleArm,
} from "@/lib/seoTitleExperiment.mjs";

type DishProvenance = {
  original_name_native: string | null;
  primary_tribe_ethnicity: string | null;
  region: string | null;
  phonetic_spelling: string | null;
};

type RegionJoin = { name: string } | null;

type RecipeRow = CookableRecipe & {
  dish_id?: string | null;
  region_id?: string | null;
  local_names?: string[] | null;
  ethnic_group?: string | null;
  occasion_tags?: string[] | null;
  diet_claims_verified?: boolean | null;
  dishes?: DishProvenance | DishProvenance[] | null;
  regions?: RegionJoin | RegionJoin[] | null;
};

function firstJoin<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

const RELATED_COUNT = 6;

/** Public recipes from one country, by name. */
const sameCountryRecipes = (country: string, exceptId: string) =>
  supabase
    .from("recipes")
    .select("id,name,slug,country,image_url,category")
    .eq("country", country)
    .neq("id", exceptId)
    // Same gate as applyPublicRecipeGate, whose generic is too deep for tsc here.
    .match({ status: "published", noindex: false })
    .order("name");

const RecipeDetail = () => {
  const { slug } = useParams();
  const aliasTarget = slug ? recipeAliasRedirectTarget(slug) : null;
  const storageSlug = slug ? recipeStorageSlug(slug) : "";
  const publicSlug = slug ? canonicalRecipeSlug(slug) : "";
  // Recipe data embedded in the prerendered page: render it now, refresh it in the background.
  const [initial] = useState(() => {
    const found = readInitialRecipe(slug);
    return found
      ? {
          recipe: withParsedRecipeFields(found.recipe as unknown as RecipeRow) as RecipeRow,
          rating: found.rating as { average: number; count: number } | null,
        }
      : null;
  });
  /** Slug and default servings of the recipe on screen, so a refresh never blanks it or undoes scaling. */
  const shown = useRef<{ slug: string; servings: number } | null>(
    initial && slug ? { slug, servings: initial.recipe.servings || 4 } : null
  );
  const [loading, setLoading] = useState(!initial);
  const [recipe, setRecipe] = useState<RecipeRow | null>(initial?.recipe ?? null);
  const [related, setRelated] = useState<CookableRecipe[]>([]);
  const [servings, setServings] = useState(initial?.recipe.servings || 4);
  const [cooking, setCooking] = useState(false);
  const [cookMode, setCookMode] = useState(false);
  const [rateAfterCook, setRateAfterCook] = useState(false);
  const [stepMedia, setStepMedia] = useState<StepMediaMap>({});
  /** T14: structured steps when `recipe_steps` is migrated; null = use legacy JSON only. */
  const [recipeStepRows, setRecipeStepRows] = useState<RecipeStepRow[] | null>(null);
  const { preferLocal, toggle: toggleLocalNames } = usePreferLocalNames();
  const { t } = useUiLocale();
  const [ratingSummary, setRatingSummary] = useState<{ average: number; count: number } | null>(
    initial?.rating ?? null
  );
  const { dataSaver } = useDataSaver();

  const onSummaryChange = useCallback((summary: { average: number; count: number } | null) => {
    setRatingSummary(summary);
  }, []);

  const onRateAfterCookHandled = useCallback(() => setRateAfterCook(false), []);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      const refreshing = shown.current?.slug === slug ? shown.current : null;
      if (!refreshing) {
        shown.current = null;
        setLoading(true);
        setRecipeStepRows(null);
      }

      if (isBrowserOffline()) {
        if (refreshing) return;
        const cached = getCachedRecipes().find(
          (r) => r.slug === slug || r.slug === storageSlug || r.slug === publicSlug
        );
        if (cached) {
          if (cancelled) return;
          setRecipe(
            withParsedRecipeFields({
              ...cached,
              ingredients: cached.ingredients ?? null,
              steps: cached.steps ?? null,
            } as RecipeRow)
          );
          setServings(cached.servings || 4);
          setRelated([]);
          setLoading(false);
          return;
        }
      }

      // Use * + embeds — production DB lacks recipes.local_names / recipes.ethnic_group
      // (those live on dishes). Explicit column lists that include missing cols → HTTP 400.
      const selectCols =
        "*, dishes(original_name_native, primary_tribe_ethnicity, region, phonetic_spelling), regions(name)";

      let rec: RecipeRow | null = null;
      {
        const lookupSlug = storageSlug || slug;
        const { data, error } = await supabase
          .from("recipes")
          .select(selectCols)
          .eq("slug", lookupSlug)
          .maybeSingle();
        // A failed refresh must not replace a recipe that is already on screen with "not found".
        if (error && refreshing) return;
        rec = (data as unknown as RecipeRow | null) ?? null;
      }
      if (!rec && storageSlug && storageSlug !== slug) {
        const { data } = await supabase.from("recipes").select(selectCols).eq("slug", slug).maybeSingle();
        rec = (data as unknown as RecipeRow | null) ?? null;
      }
      if (!rec) {
        const dishLookup = storageSlug || slug;
        const { data: d } = await supabase
          .from("dishes")
          .select("id,name")
          .eq("slug", dishLookup)
          .maybeSingle();
        if (d) {
          const { data } = await supabase
            .from("recipes")
            .select(selectCols)
            .or(`dish_id.eq.${d.id},name.eq.${d.name}`)
            .limit(1);
          rec = ((data?.[0] as unknown as RecipeRow | undefined) ?? null);
        }
      }
      if (cancelled) return;

      const parsed = rec ? (withParsedRecipeFields(rec) as RecipeRow) : null;
      const defaultServings = rec?.servings || 4;
      setRecipe(parsed);
      setServings((current) =>
        refreshing && current !== refreshing.servings ? current : defaultServings
      );
      shown.current = parsed ? { slug, servings: defaultServings } : null;
      // Unblock first paint before secondary queries finish
      setLoading(false);

      if (!parsed?.id) {
        setRatingSummary(null);
        setRelated([]);
        return;
      }

      const canonicalSlug = canonicalRecipeSlug(parsed.slug || slug || "");
      if (isAfricanRecipe(parsed) && !isCulturalNote(parsed)) {
        cacheRecipe({
          id: parsed.id!,
          name: parsed.name,
          country: parsed.country || "",
          image_url: parsed.image_url ?? null,
          prep_time: parsed.prep_time ?? null,
          cook_time: parsed.cook_time ?? null,
          servings: parsed.servings ?? null,
          difficulty: parsed.difficulty ?? null,
          summary: parsed.summary ?? null,
          slug: canonicalSlug,
          ingredients: parsed.ingredients,
          steps: parsed.steps,
        });
        trackRecipeView({
          id: parsed.id!,
          slug: canonicalSlug,
          name: parsed.name,
          country: parsed.country || undefined,
          imageUrl: parsed.image_url,
        });
      }
      track(EVENTS.RECIPE_VIEWED, {
        slug: parsed.slug || slug,
        name: parsed.name,
        country: parsed.country,
      });
      const experimentSlug = String(parsed.slug || slug || "");
      const titleArm = seoTitleArm(experimentSlug);
      if (titleArm !== "not_in_experiment") {
        track(EVENTS.SEO_TITLE_EXPERIMENT_EXPOSURE, {
          experiment_id: SEO_TITLE_EXPERIMENT_ID,
          slug: experimentSlug,
          arm: titleArm,
        });
      }

      const [summaryRes, relatedRes, structuredSteps] = await Promise.all([
        supabase
          .from("recipe_ratings_summary")
          .select("average_rating, total_reviews")
          .eq("recipe_id", parsed.id)
          .maybeSingle(),
        rec?.country
          ? // By name after this one, so each recipe leads on to the next, not always the same six.
            sameCountryRecipes(rec.country, rec.id).gt("name", rec.name).limit(RELATED_COUNT)
          : Promise.resolve({ data: null as { id: string; name: string; slug?: string; country?: string; image_url?: string; category?: string }[] | null }),
        fetchRecipeSteps(parsed.id),
      ]);

      if (cancelled) return;

      if (structuredSteps && structuredSteps.length > 0) {
        setRecipeStepRows(structuredSteps);
      }

      const summary = summaryRes.data;
      if (summary?.total_reviews && summary.total_reviews > 0) {
        setRatingSummary({
          average: Number(summary.average_rating) || 0,
          count: Number(summary.total_reviews) || 0,
        });
      } else {
        setRatingSummary(null);
      }

      let relatedRows = relatedRes.data || [];
      if (rec?.country && relatedRows.length < RELATED_COUNT) {
        // Near the end of the alphabet: carry on from the start.
        const { data: first } = await sameCountryRecipes(rec.country, rec.id).limit(RELATED_COUNT);
        if (cancelled) return;
        const have = new Set(relatedRows.map((r) => r.id));
        relatedRows = [...relatedRows, ...(first || []).filter((r) => !have.has(r.id))].slice(0, RELATED_COUNT);
      }
      setRelated(dataSaver ? relatedRows.map((r) => ({ ...r, image_url: null })) : relatedRows);

      // Optional per-step media for cook mode (graceful if table empty / RLS blocks).
      const { data: mediaRows } = await supabase
        .from("media_assets")
        .select("file_path,step_number,is_primary_thumbnail")
        .eq("recipe_id", parsed.id)
        .not("step_number", "is", null);
      if (!cancelled && mediaRows?.length) {
        const map: StepMediaMap = {};
        for (const row of mediaRows) {
          if (row.step_number != null && row.file_path) map[row.step_number] = row.file_path;
        }
        setStepMedia(map);
      } else if (!cancelled) {
        setStepMedia({});
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, dataSaver]);

  const curatedCooking = getDishCookingPage(slug) || getDishCookingPage(recipe?.slug);
  const dish = firstJoin(recipe?.dishes);
  const regionJoin = firstJoin(recipe?.regions);
  const regionNameEarly = regionJoin?.name || dish?.region || null;
  const dishCooking = useMemo(
    () =>
      resolveDishCookingPage(
        slug || recipe?.slug,
        recipe,
        {
          regionName: regionNameEarly,
          nativeName: dish?.original_name_native,
          phonetic: dish?.phonetic_spelling,
        },
        curatedCooking
      ),
    [slug, recipe, regionNameEarly, dish?.original_name_native, dish?.phonetic_spelling, curatedCooking]
  );
  const base = dishCooking?.quick_facts?.servings || recipe?.servings || 4;
  const mult = servings / base;
  const steps = useMemo(() => {
    if (recipeStepRows?.length) return normalizeStepsForCookMode(recipeStepRows);
    return normalizeStepsForCookMode(recipe?.steps);
  }, [recipe, recipeStepRows]);
  const tips = useMemo(() => {
    const t: string[] = [];
    const tagTips = toList(recipe?.tags).filter((x): x is string => typeof x === "string" && /tip|store|serve/i.test(x));
    t.push(...tagTips);
    if (recipe?.cuisine_type) t.push(`Serve as part of a ${recipe.cuisine_type} meal.`);
    if (recipe?.world_equivalent_dish) t.push(`Similar to ${recipe.world_equivalent_dish} — use that as a texture reference.`);
    t.push("Store leftovers covered in the fridge and eat within 2–3 days; reheat until piping hot.");
    t.push("Taste and adjust salt and heat at the end of cooking — village and city versions vary.");
    return t;
  }, [recipe]);

  const cookIngredients = dishCooking
    ? dishCookingIngredients(dishCooking)
    : recipe?.ingredients;
  const effectiveRecipeSteps = useMemo(() => {
    if (recipeStepRows?.length) return recipeStepsToStepValues(recipeStepRows);
    return recipe?.steps ?? null;
  }, [recipe?.steps, recipeStepRows]);

  const cookSteps = dishCooking
    ? dishCookingSteps(dishCooking)
    : resolveCookSteps(null, effectiveRecipeSteps, recipe?.ingredients);

  const regionName = dishCooking?.hero.region || regionNameEarly;
  const localNames = useMemo(() => {
    const fromRecipe = recipe?.local_names?.filter(Boolean) || [];
    const fromDish = dish?.original_name_native ? [dish.original_name_native] : [];
    return [...new Set([...fromRecipe, ...fromDish])];
  }, [recipe?.local_names, dish?.original_name_native]);
  const localNamesEnriched = useMemo(() => {
    const native = dishCooking?.story_and_culture?.original_name_native;
    if (native && !localNames.includes(native)) return [native, ...localNames];
    return localNames;
  }, [localNames, dishCooking?.story_and_culture?.original_name_native]);
  const ethnicGroup =
    dishCooking?.story_and_culture?.primary_tribe_ethnicity ||
    recipe?.ethnic_group ||
    dish?.primary_tribe_ethnicity ||
    null;

  if (cookMode && recipe) {
    return (
      <CookMode
        recipeName={dishCooking?.hero.name || recipe.name}
        steps={cookSteps && cookSteps.length ? cookSteps : []}
        ingredients={cookIngredients || recipe.ingredients}
        equipment={dishCooking?.equipment || null}
        prepTasks={dishCooking?.mise_en_place?.checklist || null}
        multiplier={mult}
        baseServings={dishCooking?.quick_facts?.servings || recipe.servings || 4}
        country={dishCooking?.hero.country || recipe.country}
        recipeId={recipe.id}
        dishId={recipe.dish_id}
        regionId={recipe.region_id}
        stepMedia={stepMedia}
        onClose={(lastIndex) => {
          setCookMode(false);
          const stepCount = Array.isArray(cookSteps) ? cookSteps.length : 0;
          // Prompt for a first rating when the cook finishes (last step) and none exist yet.
          if (stepCount > 0 && lastIndex >= stepCount - 1 && !(ratingSummary && ratingSummary.count > 0)) {
            setRateAfterCook(true);
          }
        }}
      />
    );
  }

  // Full guide uses the same Preparation Checklist → cook transition as Start cooking.
  if (cooking && recipe) {
    return (
      <CookMode
        recipeName={dishCooking?.hero.name || recipe.name}
        steps={cookSteps && cookSteps.length ? cookSteps : []}
        ingredients={cookIngredients || recipe.ingredients}
        equipment={dishCooking?.equipment || null}
        prepTasks={dishCooking?.mise_en_place?.checklist || null}
        multiplier={mult}
        baseServings={dishCooking?.quick_facts?.servings || recipe.servings || 4}
        country={dishCooking?.hero.country || recipe.country}
        recipeId={recipe.id}
        dishId={recipe.dish_id}
        regionId={recipe.region_id}
        stepMedia={stepMedia}
        onClose={() => setCooking(false)}
      />
    );
  }

  const title = dishCooking?.hero.name || recipe?.name || "Recipe";
  const country = dishCooking?.hero.country || recipe?.country || "";
  const photoCredit = recipePhotoCredit(recipe);
  const localHeading = preferLocal && localNamesEnriched[0] ? localNamesEnriched[0] : title;
  const nameGloss =
    preferLocal && localNamesEnriched[0]
      ? title
      : localNamesEnriched.length > 0
        ? localNamesEnriched.join(" · ")
        : "";
  const seoBase = resolveRecipeSeo({
    slug: publicSlug || slug,
    name: title,
    country,
    summary: recipe?.summary || dishCooking?.hero.summary,
    briefDescription: recipe?.brief_description,
    localName: localNamesEnriched[0] || null,
    localNames: localNamesEnriched,
    recipe,
  });
  // Description always comes from resolveRecipeSeo so the rendered page matches the prerendered shell.
  const seo = dishCooking?.seo
    ? {
        ...seoBase,
        title: dishCooking.seo.title || seoBase.title,
      }
    : seoBase;
  const enrichment = getRecipeSeoEnrichment(storageSlug || slug);
  // Keep Global recipes reachable in-app, but demote them from organic search
  // so African topical authority compounds (GSC off-brand dilution fix).
  const african = isAfricanRecipe(recipe);
  // Soft-404 guard: missing recipes must not self-canonicalize as indexable URLs.
  const missing = !loading && !recipe;
  const emptyMethod =
    Boolean(recipe) &&
    (!Array.isArray(recipe?.steps) || recipe.steps.length === 0) &&
    (!Array.isArray(recipe?.ingredients) || recipe.ingredients.length === 0);

  const canonicalHref = slug ? canonicalizeInternalHref(`/recipe/${slug}`) : "";
  if (canonicalHref && slug && canonicalHref !== `/recipe/${slug}`) {
    return <Navigate to={canonicalHref} replace />;
  }
  if (aliasTarget) {
    return <Navigate to={`/recipe/${aliasTarget}`} replace />;
  }
  if (recipe && isCulturalNote(recipe)) {
    return <CulturalNotePage recipe={recipe} slug={publicSlug || slug || ""} />;
  }

  return (
    <div className="min-h-screen">
      {/* Until the recipe loads, keep the shell's own meta rather than a generic placeholder. */}
      {!loading && <PageMeta
        title={missing ? "Recipe Not Found | LadhaQuest" : seo.title}
        description={
          missing
            ? "That recipe could not be found. Browse authentic African recipes on LadhaQuest."
            : seo.description
        }
        keywords={
          missing
            ? undefined
            : [
                title,
                ...localNamesEnriched,
                ...localNamesEnriched.map((n) => `${n} recipe`),
                country && `${country} recipe`,
                country && `${country} food`,
                ...(enrichment?.keyPhrases || []),
                "african recipes",
                "african diaspora recipes",
              ]
                .filter(Boolean)
                .join(", ")
        }
        canonical={toCanonicalUrl(
          missing ? "/recipe-index" : `/recipe/${publicSlug || slug}`
        )}
        ogImage={recipe?.image_url ? toAbsoluteImageUrl(recipe.image_url) : undefined}
        type="article"
        noIndex={
          missing ||
          emptyMethod ||
          (Boolean(recipe) && !african) ||
          // Import artefacts stay reachable but out of the index until renamed.
          isEgyptMinaSlug(slug) ||
          publishGateBlocks(publicSlug || slug) ||
          isIndexHeld(publicSlug || slug) ||
          shouldNoIndexRecipe(recipe)
        }
      />}
      {recipe && isCookbookDerived(recipe) && (
        <div className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-950 dark:text-amber-100">
          This recipe is under content-rights review and is not indexed. We are rewriting or
          licensing sourced cookbook text before full publication.
        </div>
      )}
      {recipe && (
        <RecipeSchema
          recipe={{
            name: recipe.name,
            image_url: recipe.image_url,
            video_url: recipe.video_url,
            summary: seo.description,
            brief_description: recipe.brief_description,
            country: recipe.country,
            cuisine_type: recipe.cuisine_type,
            category: recipe.category,
            prep_time: prepMinutes(recipe),
            cook_time: cookMinutes(recipe),
            prep_time_minutes: recipe.prep_time_minutes,
            cook_time_minutes: recipe.cook_time_minutes,
            diet_claims_verified: recipe.diet_claims_verified,
            servings: recipe.servings,
            difficulty: recipe.difficulty,
            ingredients: recipe.ingredients,
            steps: effectiveRecipeSteps ?? recipe.steps,
            tags: recipe.tags,
            dietary_tags: recipe.dietary_tags,
            occasion_tags: recipe.occasion_tags,
            local_names: localNames,
            ethnic_group: ethnicGroup,
            created_at: recipe.created_at,
            updated_at: recipe.updated_at,
            slug: recipe.slug || slug,
            calories: recipe.calories,
            protein: recipe.protein,
            carbs: recipe.carbs,
            fats: recipe.fats,
          }}
          rating={ratingSummary}
        />
      )}
      <Navigation />
      <main className="pt-20 pb-28 md:pb-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Recipes", href: "/recipe-index" },
              ...(country ? [{ label: country, href: countryPath(country) }] : []),
              { label: title },
            ]}
          />
          {loading ? (
            <div className="space-y-4"><Skeleton className="h-72 w-full" /><Skeleton className="h-40 w-full" /></div>
          ) : !recipe ? (
            <Card><CardContent className="py-16 text-center">
              <ChefHat className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <h1 className="text-xl font-semibold mb-4">Recipe not found</h1>
              <Button asChild variant="outline"><Link to="/atlas">Back to the atlas</Link></Button>
            </CardContent></Card>
          ) : (
            <>
              <header className="grid lg:grid-cols-5 gap-8 mb-10">
                <div className="lg:col-span-3">
                  <div className="rounded-lg overflow-hidden h-64 lg:h-96">
                    <RecipeImagePlaceholder
                      name={title}
                      country={country}
                      imageUrl={recipe.image_url}
                      className="h-full min-h-64 w-full !aspect-auto"
                      width={1200}
                      height={900}
                      priority
                    />
                  </div>
                  {isRecipeIllustration(recipe) && (
                    <p className="mt-2 text-xs text-muted-foreground">{ILLUSTRATION_LABEL}</p>
                  )}
                  {photoCredit && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Photo:{" "}
                      <a href={photoCredit.source} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.author}</a>,{" "}
                      <a href={photoCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.license}</a>, via {photoCredit.via} (resized)
                    </p>
                  )}
                </div>
                <div className="lg:col-span-2">
                  <h1 className="mb-3 text-3xl font-bold leading-tight sm:text-4xl">{localHeading}</h1>
                  {nameGloss && <p className="mb-2 text-muted-foreground italic">{nameGloss}</p>}
                  <div className="mb-3">
                    <LocalNameToggle
                      preferLocal={preferLocal}
                      onToggle={toggleLocalNames}
                      disabled={localNames.length === 0}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {country && <Badge variant="secondary">{getCountryFlag(country)} {country}</Badge>}
                    {regionName && <Badge variant="outline">{regionName}</Badge>}
                    {recipe.continent && <Badge variant="outline">{recipe.continent}</Badge>}
                    {recipe.category && <Badge variant="outline">{recipe.category}</Badge>}
                    {(() => {
                      const verification = verificationLabel(
                        recipe.verification_status,
                        recipe.is_verified_authentic
                      );
                      if (!verification) return null;
                      return (
                        <Badge variant="outline" className="gap-1" title={verification.detail}>
                          <ShieldCheck className="h-3 w-3" />
                          {verification.label}
                        </Badge>
                      );
                    })()}
                    {ratingSummary && ratingSummary.count > 0 && (
                      <Badge variant="outline">
                        ★ {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
                      </Badge>
                    )}
                    <NutritionBadge calories={recipe.calories} protein={recipe.protein} carbs={recipe.carbs} fats={recipe.fats} />
                  </div>
                  <RecipeDirectAnswer
                    name={title}
                    country={country}
                    summary={recipe.summary}
                    briefDescription={recipe.brief_description}
                    category={recipe.category}
                    slug={recipe.slug || slug}
                  />
                  <div className="mb-5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 sm:gap-3 sm:text-sm">
                    <div className="rounded-md border p-2 sm:p-3"><Clock className="mb-1 h-4 w-4 text-primary" />Prep {prepMinutes(recipe) ?? "—"} min</div>
                    <div className="rounded-md border p-2 sm:p-3"><Clock className="mb-1 h-4 w-4 text-primary" />Cook {cookMinutes(recipe) ?? "—"} min</div>
                    <div className="rounded-md border p-2 sm:p-3"><Clock className="mb-1 h-4 w-4 text-primary" />Total {totalMinutes(recipe) || "—"} min</div>
                    <div className="rounded-md border p-2 sm:p-3"><ChefHat className="mb-1 h-4 w-4 text-primary" />{recipe.difficulty || "—"}</div>
                    <div className="rounded-md border p-2 sm:p-3">
                      <span className="mb-1 block text-[10px] uppercase tracking-wide text-muted-foreground">Heat</span>
                      {recipe.heat_level != null ? `${recipe.heat_level}/5` : "—"}
                    </div>
                  </div>
                  <RecipeMobilePrepTabs
                    ingredients={cookIngredients || recipe.ingredients}
                    steps={cookSteps || recipe.steps}
                    baseServings={base}
                    multiplier={mult}
                    onMultiplierChange={(m) => setServings(Math.max(1, Math.round(base * m)))}
                    history={
                      dishCooking?.story_and_culture?.history_short || recipe.history
                    }
                    ethnicGroup={ethnicGroup}
                    worldEquivalent={
                      dishCooking?.story_and_culture?.world_equivalent_dish ||
                      recipe.world_equivalent_dish
                    }
                    calories={
                      dishCooking?.nutrition?.per_serving?.calories ?? recipe.calories
                    }
                    protein={
                      dishCooking?.nutrition?.per_serving?.protein_g ?? recipe.protein
                    }
                    carbs={dishCooking?.nutrition?.per_serving?.carbs_g ?? recipe.carbs}
                    fats={dishCooking?.nutrition?.per_serving?.fats_g ?? recipe.fats}
                    safetyNotes={
                      dishCooking?.dietary_and_allergen_badges?.safety_notes ||
                      recipe.safety_notes
                    }
                    allergenTags={
                      dishCooking?.dietary_and_allergen_badges?.allergen_tags ||
                      recipe.allergen_tags
                    }
                    country={country}
                    dishName={title}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="hero" className="h-12 hover:scale-100" onClick={() => setCookMode(true)}><Utensils className="mr-2 h-4 w-4" />{t("cta.startCooking")}</Button>
                    <Button variant="outline" className="h-12" asChild>
                      <a
                        href="#recipe-ingredients"
                        onClick={() =>
                          track(EVENTS.JUMP_TO_RECIPE, {
                            recipe_id: recipe.id,
                            device: window.innerWidth < 768 ? "mobile" : "desktop",
                          })
                        }
                      >
                        {t("cta.jumpToRecipe")}
                      </a>
                    </Button>
                    <Button variant="outline" className="hidden h-12 sm:inline-flex" onClick={() => setCooking(true)}>Full guide</Button>
                    <Button asChild variant="outline" className="h-12">
                      <a href="#reviews">I made this</a>
                    </Button>
                    <SaveButton type="recipe" slug={recipe.slug} id={recipe.id} label={recipe.name} />
                    <div className="hidden flex-wrap gap-2 sm:flex">
                      {recipe.id && recipe.slug && (
                        <RecipeBoxSave
                          recipeId={recipe.id}
                          slug={recipe.slug}
                          name={recipe.name}
                          country={recipe.country}
                          imageUrl={recipe.image_url}
                          ingredients={recipe.ingredients}
                          steps={effectiveRecipeSteps ?? recipe.steps}
                          servings={recipe.servings}
                          prepTime={prepMinutes(recipe)}
                          cookTime={cookMinutes(recipe)}
                        />
                      )}
                      <PrintRecipeButton recipe={recipe} servingMultiplier={mult} />
                    </div>
                  </div>
                  <RecipeTrustNotice verificationStatus={recipe.verification_status} isVerifiedAuthentic={recipe.is_verified_authentic} safetyNotes={recipe.safety_notes} itemType={recipe.item_type} className="mt-4" />
                  <UpdatedDate
                    path={`/recipe/${publicSlug || slug}`}
                    fallback={{ datePublished: recipe.created_at || undefined, dateModified: recipeModifiedDate(recipe) }}
                    className="mt-3 text-xs text-muted-foreground"
                  />
                  <RecipeRecordStatus
                    hasPhoto={Boolean(recipe.image_url) && !isRecipeIllustration(recipe)}
                    localNameCount={localNames.length}
                    ingredientCount={Array.isArray(recipe.ingredients) ? recipe.ingredients.length : 0}
                    stepCount={steps.length}
                    sources={recipe.history_sources}
                  />
                </div>
              </header>

              <div className="grid lg:grid-cols-3 gap-8">
                <div className="space-y-4">
                  <Card>
                    <CardContent className="p-4 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm"><Users className="w-4 h-4 text-primary" />Servings</span>
                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="outline" className="h-11 w-11" aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))}><Minus className="w-4 h-4" /></Button>
                        <span className="w-6 text-center font-semibold">{servings}</span>
                        <Button size="icon" variant="outline" className="h-11 w-11" aria-label="More servings" onClick={() => setServings((s) => s + 1)}><Plus className="w-4 h-4" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                  <div className="hidden md:block">
                    <IngredientChecklist
                      ingredients={cookIngredients || recipe.ingredients}
                      multiplier={mult}
                      country={country || ""}
                      dishName={title}
                    />
                  </div>
                  <RecipeShopLinks recipeId={recipe.id} recipeSlug={recipe.slug || slug} country={country} />
                  {!curatedCooking && (
                    <RecipeSubstitutionsSummary
                      ingredients={cookIngredients || recipe.ingredients}
                      country={country}
                    />
                  )}
                  <RecipeProvenance
                    recipeName={title}
                    recipeSlug={recipe.slug || slug}
                    country={country}
                    region={regionName}
                    localNames={localNamesEnriched}
                    ethnicGroup={ethnicGroup}
                    occasionTags={
                      dishCooking?.dietary_and_allergen_badges?.occasion_tags || recipe.occasion_tags
                    }
                    history={
                      dishCooking?.story_and_culture?.history_short || recipe.history
                    }
                    historySources={recipe.history_sources}
                  />
                </div>

                <div className="lg:col-span-2 space-y-6">
                  {recipe.video_url && (
                    <Card>
                      <CardHeader><CardTitle>Watch how it&apos;s made</CardTitle></CardHeader>
                      <CardContent>
                        <RecipeVideoEmbed
                          videoUrl={recipe.video_url}
                          recipeName={title}
                          recipeUrl={`https://www.ladhaquest.com/recipe/${slug}`}
                          uploadDate={recipe.created_at}
                          description={dishCooking?.hero.summary || recipe.summary || recipe.brief_description}
                          thumbnailUrl={recipe.image_url}
                        />
                      </CardContent>
                    </Card>
                  )}

                  {dishCooking ? (
                    <DishCookingGuideSections page={dishCooking} />
                  ) : (
                    <>
                      <Card id="method">
                        <CardHeader><CardTitle>Method</CardTitle></CardHeader>
                        <CardContent>
                          {steps.length ? (
                            <ol className="space-y-4">
                              {steps.map((s, i) => (
                                <li key={i} className="flex gap-4" id={`step${i + 1}`}>
                                  <span className="shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">{i + 1}</span>
                                  <p className="pt-1">{s}</p>
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className="text-muted-foreground">Method is being verified for this dish.</p>
                          )}
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Lightbulb className="w-5 h-5 text-primary" />
                            Tips & storage
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                            {tips.map((t, i) => (
                              <li key={i}>{t}</li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </>
                  )}

                  {enrichment && slug && (
                    <RecipeSeoEnrichmentBlock slug={slug} enrichment={enrichment} />
                  )}

                  {!enrichment?.faqs?.length && slug && (
                    <>
                      <FaqSchema
                        faqs={buildDefaultRecipeFaqs({
                          name: title,
                          country,
                          prepTime: prepMinutes(recipe),
                          cookTime: cookMinutes(recipe),
                          servings: recipe.servings,
                        })}
                        idKey={`${slug}-default`}
                      />
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <HelpCircle className="w-5 h-5 text-primary" />
                            Frequently asked questions
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Accordion type="multiple" className="w-full">
                            {buildDefaultRecipeFaqs({
                              name: title,
                              country,
                              prepTime: prepMinutes(recipe),
                              cookTime: cookMinutes(recipe),
                              servings: recipe.servings,
                            }).map((item, i) => (
                              <AccordionItem key={i} value={`default-faq-${i}`}>
                                <AccordionTrigger className="text-left text-sm sm:text-base">
                                  {item.q}
                                </AccordionTrigger>
                                <AccordionContent className="text-muted-foreground">
                                  {item.a}
                                </AccordionContent>
                              </AccordionItem>
                            ))}
                          </Accordion>
                          <p className="mt-4 text-sm">
                            <Link to="/african-ingredients" className="text-primary hover:underline">
                              African ingredients & substitutions
                            </Link>
                            {" · "}
                            <Link to="/african-diaspora-recipes" className="text-primary hover:underline">
                              Cooking African food abroad
                            </Link>
                            {country && (
                              <>
                                {" · "}
                                <Link to={countryPath(country)} className="text-primary hover:underline">
                                  {country} food guide
                                </Link>
                              </>
                            )}
                          </p>
                        </CardContent>
                      </Card>
                    </>
                  )}

                  {recipe.history && (
                    <Card>
                      <CardHeader><CardTitle className="flex items-center gap-2"><Globe2 className="w-5 h-5 text-primary" />Cultural history</CardTitle></CardHeader>
                      <CardContent className="text-muted-foreground space-y-3">
                        <p className="whitespace-pre-line">{recipe.history}</p>
                        <SourceCitations sources={recipe.history_sources} />
                      </CardContent>
                    </Card>
                  )}

                  {/* Ads only when publisher ID + marketing consent + quality gate pass. */}
                  {!missing && recipeAllowsAds(recipe, { slug }) && (
                    <AdSenseSlot className="mx-auto max-w-3xl" />
                  )}

                  {recipe.id && (
                    <>
                      <FirstRatingNudge
                        recipeId={recipe.id}
                        recipeName={recipe.name}
                        recipeSlug={recipe.slug || slug}
                        hasRatings={Boolean(ratingSummary && ratingSummary.count > 0)}
                        openAfterCook={rateAfterCook}
                        onOpenAfterCookHandled={onRateAfterCookHandled}
                      />
                      <RecipeReviews
                        recipeId={recipe.id}
                        recipeName={recipe.name}
                        recipeSlug={recipe.slug}
                        recipeCountry={recipe.country}
                        onSummaryChange={onSummaryChange}
                      />
                    </>
                  )}

                  <RelatedLinks path={`/recipe/${publicSlug || slug}`} className="" />

                  {related.length > 0 && (
                    <Card>
                      <CardHeader><CardTitle>More from {country}</CardTitle></CardHeader>
                      <CardContent className="grid sm:grid-cols-2 gap-3">
                        {related.map((r) => (
                          <Link key={r.id} to={`/recipe/${canonicalRecipeSlug(r.slug || toSlug(r.name))}`} className="flex gap-3 items-center rounded-md border p-2 hover:border-primary/50">
                            <div className="w-14 h-14 rounded overflow-hidden shrink-0 bg-muted">
                              <RecipeImagePlaceholder name={r.name} country={r.country} imageUrl={r.image_url} className="h-14 w-14" />
                            </div>
                            <div className="min-w-0"><p className="font-medium text-sm truncate">{r.name}</p><p className="text-xs text-muted-foreground">{r.category || country}</p></div>
                          </Link>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      {recipe && !loading && (
        <MobileCookCtaBar onStart={() => setCookMode(true)} />
      )}
      <Footer />
    </div>
  );
};

export default RecipeDetail;
