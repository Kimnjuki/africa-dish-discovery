/** Canonical dish cooking page payload (mobile-first kitchen UX). */

export type DishCookingTimer = {
  label: string;
  seconds: number;
  auto_start_prompt?: boolean;
} | null;

export type DishCookingStep = {
  step_number: number;
  title: string;
  phase: string;
  instruction: string;
  duration_minutes?: number;
  timer?: DishCookingTimer;
  heat?: string;
  ingredients_used?: string[];
  sensory_cues?: { look?: string; smell?: string; sound?: string; touch?: string };
  pro_tip?: string;
  common_mistake?: string;
  checkpoint?: string;
  image?: { file_path?: string; alt?: string };
};

export type DishCookingIngredientItem = {
  name: string;
  quantity?: number | string;
  unit?: string;
  display_text: string;
  preparation_note?: string;
  is_optional?: boolean;
  sort_order?: number;
  substitutions?: { name: string; ratio?: string; impact?: string }[];
  diy_blend?: { note?: string; components?: string[] };
  link_recipe_slug?: string;
};

export type DishCookingIngredientGroup = {
  group_label: string;
  items: DishCookingIngredientItem[];
};

export type DishCookingPage = {
  slug: string;
  aliases?: string[];
  seo?: {
    title?: string;
    meta_description?: string;
    canonical_path?: string;
  };
  hero: {
    name: string;
    tagline?: string;
    summary?: string;
    country?: string;
    region?: string;
    cuisine_type?: string;
    category?: string;
    badges?: string[];
    image?: { file_path?: string; alt?: string };
  };
  quick_facts?: {
    prep_time_minutes?: number;
    cook_time_minutes?: number;
    total_time_minutes?: number;
    servings?: number;
    difficulty?: string;
    heat_level?: number;
    heat_profile?: string;
    pot_type?: string;
  };
  dietary_and_allergen_badges?: {
    dietary_tags?: string[];
    allergen_tags?: string[];
    occasion_tags?: string[];
    safety_notes?: string;
  };
  story_and_culture?: {
    original_name_native?: string;
    phonetic_spelling?: string;
    primary_tribe_ethnicity?: string;
    cultural_significance?: string;
    world_equivalent_dish?: string;
    history_short?: string;
  };
  ingredients: {
    base_servings: number;
    groups: DishCookingIngredientGroup[];
    to_taste_items?: string[];
    scaling_rules?: { liquid_ratio?: string; pot_size_warning?: string };
  };
  equipment?: { name: string; why?: string; required?: boolean }[];
  mise_en_place?: {
    title?: string;
    checklist: string[];
  };
  steps: {
    items: DishCookingStep[];
  };
  troubleshooting?: { problem: string; cause: string; fix: string }[];
  variations?: { name: string; variant_type?: string; note?: string; changes?: string[] }[];
  serving_and_storage?: {
    serving_suggestions?: string[];
    make_ahead?: string;
    storage?: {
      cooling?: string;
      fridge?: string;
      freezer?: string;
      reheating?: string;
    };
  };
  nutrition?: {
    per_serving?: {
      calories?: number;
      protein_g?: number;
      carbs_g?: number;
      fats_g?: number;
    };
    is_estimate?: boolean;
    disclaimer?: string;
  };
};
