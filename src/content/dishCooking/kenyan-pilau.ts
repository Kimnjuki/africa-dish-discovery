import type { DishCookingPage } from "./types";

/** Reference implementation of the dish cooking page content model. */
export const kenyanPilauPage: DishCookingPage = {
  slug: "kenyan-pilau",
  aliases: ["pilau-kenya"],
  seo: {
    title: "Kenyan Pilau Recipe: Spiced Beef Rice, Step by Step | LadhaQuest",
    meta_description:
      "Cook authentic Kenyan pilau with beef, fragrant pilau masala and perfectly separate grains. Timers, substitutions and troubleshooting for every kitchen.",
    canonical_path: "/recipe/pilau-kenya",
  },
  hero: {
    name: "Kenyan Pilau",
    tagline: "Fragrant spiced rice with tender beef: the dish of weddings, Sundays and celebrations.",
    summary:
      "Beef is simmered until tender, then its rich broth cooks the rice with caramelised onions, garlic, ginger and a warm blend of pilau spices. The result is deeply savoury, aromatic rice where every grain stays separate.",
    country: "Kenya",
    region: "Coastal / Swahili influence, now eaten nationwide",
    cuisine_type: "Swahili / Kenyan",
    category: "Main dish",
    badges: ["Authentic", "Celebration dish", "Family favourite"],
  },
  quick_facts: {
    prep_time_minutes: 20,
    cook_time_minutes: 90,
    total_time_minutes: 110,
    servings: 6,
    difficulty: "Medium",
    heat_level: 1,
    heat_profile: "Warm and aromatic, not hot. Add pili pili (chilli) on the side.",
    pot_type: "Heavy-bottomed pot (sufuria) with a tight lid",
  },
  dietary_and_allergen_badges: {
    dietary_tags: ["Halal-friendly (use halal beef)", "Dairy-free", "Gluten-free"],
    allergen_tags: [],
    occasion_tags: ["Weddings", "Eid", "Christmas", "Sunday lunch", "Family gatherings"],
    safety_notes:
      "Cook beef until fully tender and piping hot. Cool leftover rice within 1 hour and refrigerate.",
  },
  story_and_culture: {
    original_name_native: "Pilau",
    phonetic_spelling: "pee-LAU (rhymes with 'now')",
    primary_tribe_ethnicity: "Swahili (widely adopted across Kenya)",
    cultural_significance:
      "Pilau is a centrepiece of Kenyan celebration and hospitality. Its spice profile reflects centuries of Indian Ocean trade along the East African coast.",
    world_equivalent_dish: "Biryani / Persian polo",
    history_short:
      "Rice-and-spice dishes travelled along Indian Ocean trade routes to the Swahili coast and were adapted with local ingredients and techniques.",
  },
  ingredients: {
    base_servings: 6,
    groups: [
      {
        group_label: "Beef and broth",
        items: [
          {
            name: "Beef (stewing cut)",
            quantity: 750,
            unit: "g",
            display_text: "750 g beef, cut into 3 cm cubes",
            preparation_note: "Bone-in cuts such as shin give a richer broth.",
            is_optional: false,
            sort_order: 1,
            substitutions: [
              { name: "Goat meat", ratio: "1:1", impact: "Stronger flavour, needs longer boiling" },
              {
                name: "Chicken thighs (bone-in)",
                ratio: "1:1",
                impact: "Lighter; reduce boiling to 25–30 minutes",
              },
            ],
          },
          {
            name: "Water",
            quantity: 1.5,
            unit: "l",
            display_text: "About 1.5 litres water for boiling the beef",
            sort_order: 2,
          },
          {
            name: "Salt",
            quantity: 2,
            unit: "tsp",
            display_text: "2 tsp salt, adjust to taste",
            sort_order: 3,
          },
        ],
      },
      {
        group_label: "Aromatics",
        items: [
          {
            name: "Onions",
            quantity: 4,
            unit: "large",
            display_text: "4 large onions, thinly sliced",
            preparation_note: "Slice evenly so they brown at the same rate.",
            sort_order: 4,
          },
          {
            name: "Garlic",
            quantity: 6,
            unit: "cloves",
            display_text: "6 garlic cloves, crushed",
            sort_order: 5,
          },
          {
            name: "Fresh ginger",
            quantity: 2,
            unit: "tbsp",
            display_text: "2 tbsp grated fresh ginger",
            sort_order: 6,
          },
          {
            name: "Cooking oil",
            quantity: 0.5,
            unit: "cup",
            display_text: "½ cup (120 ml) cooking oil",
            sort_order: 7,
          },
        ],
      },
      {
        group_label: "Spices (pilau masala)",
        items: [
          {
            name: "Pilau masala",
            quantity: 3,
            unit: "tbsp",
            display_text: "3 tbsp pilau masala (ready-made or homemade)",
            sort_order: 8,
            diy_blend: {
              note: "Toast whole spices lightly, cool, then grind.",
              components: [
                "2 tsp cumin seeds",
                "1 tsp black peppercorns",
                "6 cloves",
                "6 cardamom pods",
                "1 small cinnamon stick",
                "½ tsp coriander seeds",
              ],
            },
          },
          {
            name: "Whole cardamom pods",
            quantity: 4,
            unit: "pods",
            display_text: "4 whole cardamom pods (optional extra aroma)",
            is_optional: true,
            sort_order: 9,
          },
          {
            name: "Cinnamon stick",
            quantity: 1,
            unit: "piece",
            display_text: "1 cinnamon stick",
            is_optional: true,
            sort_order: 10,
          },
        ],
      },
      {
        group_label: "Rice and extras",
        items: [
          {
            name: "Long-grain or basmati rice",
            quantity: 600,
            unit: "g",
            display_text: "3 cups (about 600 g) long-grain or basmati rice, washed",
            preparation_note: "Wash until water runs mostly clear, then drain.",
            sort_order: 11,
            substitutions: [
              {
                name: "Pishori rice",
                ratio: "1:1",
                impact: "Aromatic; the traditional Kenyan choice where available",
              },
            ],
          },
          {
            name: "Potatoes",
            quantity: 3,
            unit: "medium",
            display_text: "3 medium potatoes, peeled and quartered",
            is_optional: true,
            sort_order: 12,
          },
          {
            name: "Beef broth",
            quantity: 6,
            unit: "cups",
            display_text: "About 6 cups (1.5 litres) hot beef broth",
            sort_order: 13,
          },
        ],
      },
      {
        group_label: "To serve",
        items: [
          {
            name: "Kachumbari",
            display_text: "Kachumbari (tomato, onion, chilli, coriander salad)",
            is_optional: true,
            sort_order: 14,
            link_recipe_slug: "kachumbari",
          },
          {
            name: "Pili pili",
            display_text: "Pili pili (chilli sauce) to taste",
            is_optional: true,
            sort_order: 15,
          },
        ],
      },
    ],
    to_taste_items: ["Salt", "Pili pili"],
    scaling_rules: {
      liquid_ratio: "Rice to hot broth is about 1:2 by volume. Keep this ratio when scaling.",
      pot_size_warning: "Above 12 servings, cook in two pots so rice steams evenly.",
    },
  },
  equipment: [
    {
      name: "Heavy-bottomed pot (sufuria) with lid",
      why: "Even heat prevents rice from scorching.",
      required: true,
    },
    { name: "Large knife and chopping board", required: true },
    { name: "Measuring cup", why: "Keeps the rice-to-liquid ratio exact.", required: true },
    { name: "Sieve or colander", why: "For washing rice.", required: true },
    { name: "Wooden spoon", required: true },
    {
      name: "Clean cloth or foil",
      why: "Seals the lid for steaming.",
      required: false,
    },
    {
      name: "Mortar and pestle or spice grinder",
      why: "For homemade pilau masala.",
      required: false,
    },
  ],
  mise_en_place: {
    title: "Get ready before you start (15–20 minutes)",
    checklist: [
      "Cut the beef into even cubes",
      "Slice the onions thinly",
      "Crush the garlic and grate the ginger",
      "Peel and quarter the potatoes (keep in water)",
      "Wash the rice, drain, and set aside",
      "Measure the pilau masala into a small bowl",
      "Boil a kettle of water to keep topping up the broth",
    ],
  },
  steps: {
    items: [
      {
        step_number: 1,
        title: "Boil the beef until tender",
        phase: "Prepare the meat",
        instruction:
          "Put the beef in a pot with 1.5 litres of water and 2 tsp salt. Bring to a boil, skim off any foam, then cover and simmer on medium-low heat until the beef is tender.",
        duration_minutes: 50,
        timer: { label: "Beef simmer", seconds: 3000, auto_start_prompt: true },
        heat: "Medium-low, gentle bubbles",
        ingredients_used: ["Beef", "Water", "Salt"],
        sensory_cues: {
          look: "Broth turns cloudy then clear after skimming",
          touch: "Beef gives easily when pressed with a fork",
        },
        pro_tip:
          "Do not discard the broth. It cooks the rice and carries the flavour. Tougher cuts and goat may need 15–30 more minutes.",
        common_mistake: "Boiling too hard, which toughens the meat.",
        checkpoint: "A fork slides into a cube with little resistance.",
      },
      {
        step_number: 2,
        title: "Strain the beef and keep the broth",
        phase: "Prepare the meat",
        instruction:
          "Lift the beef out with a slotted spoon and set aside. Keep the broth hot on low heat. You need about 6 cups for the rice. Top up with hot water if short.",
        duration_minutes: 3,
        ingredients_used: ["Beef broth"],
        pro_tip: "Taste the broth. It should taste lightly salty, because the rice will absorb it all.",
      },
      {
        step_number: 3,
        title: "Brown the onions deeply",
        phase: "Build the flavour",
        instruction:
          "In a clean heavy pot, heat the oil over medium heat. Add the sliced onions and fry, stirring often, until deep golden brown.",
        duration_minutes: 15,
        timer: { label: "Onion browning", seconds: 900, auto_start_prompt: true },
        heat: "Medium — lower if they brown too quickly",
        ingredients_used: ["Onions", "Cooking oil"],
        sensory_cues: {
          look: "Pale, then golden, then deep amber-brown",
          smell: "Sweet and nutty",
          sound: "Steady sizzle that quiets as moisture cooks off",
        },
        pro_tip: "Well-browned onions give pilau its rich colour and sweetness. Be patient.",
        common_mistake: "Burning the onions. Black bits taste bitter — lower the heat and stir more.",
        checkpoint: "Onions are a uniform deep brown, not black.",
      },
      {
        step_number: 4,
        title: "Add garlic, ginger and spices",
        phase: "Build the flavour",
        instruction:
          "Stir in the garlic, ginger, pilau masala, cardamom and cinnamon. Cook for 1–2 minutes, stirring constantly, until fragrant.",
        duration_minutes: 2,
        timer: { label: "Spice bloom", seconds: 90, auto_start_prompt: false },
        heat: "Medium-low",
        ingredients_used: [
          "Garlic",
          "Fresh ginger",
          "Pilau masala",
          "Whole cardamom pods",
          "Cinnamon stick",
        ],
        sensory_cues: { smell: "Warm, sweet, peppery aroma fills the kitchen" },
        common_mistake: "Leaving spices unstirred — they scorch fast and turn bitter.",
        pro_tip: "If the pot looks dry, add a splash of broth.",
      },
      {
        step_number: 5,
        title: "Fry the beef in the spiced onions",
        phase: "Build the flavour",
        instruction:
          "Add the boiled beef and stir to coat. Fry for 5 minutes so the meat takes on the spices and a little colour. Add the potatoes and stir for 2 minutes.",
        duration_minutes: 7,
        timer: { label: "Fry beef", seconds: 420, auto_start_prompt: false },
        ingredients_used: ["Beef", "Potatoes"],
        sensory_cues: { look: "Beef coated in dark, glossy spiced onions" },
        pro_tip: "Scrape the bottom of the pot. Those brown bits add flavour.",
      },
      {
        step_number: 6,
        title: "Add the rice and toast it",
        phase: "Cook the rice",
        instruction:
          "Add the washed, drained rice and stir gently for 2 minutes so each grain is coated in the spiced base.",
        duration_minutes: 2,
        ingredients_used: ["Rice"],
        pro_tip: "Stir gently to avoid breaking the grains.",
      },
      {
        step_number: 7,
        title: "Pour in the hot broth",
        phase: "Cook the rice",
        instruction:
          "Pour in about 6 cups of hot broth (twice the volume of rice). Stir once, check the salt, and bring to a boil.",
        duration_minutes: 5,
        heat: "High until boiling",
        ingredients_used: ["Beef broth"],
        pro_tip: "Always add hot broth, not cold, so the rice cooks evenly.",
        common_mistake: "Adding too much liquid — this leads to mushy rice.",
        checkpoint: "Liquid sits about 1 cm above the rice. Taste: slightly salty is right.",
      },
      {
        step_number: 8,
        title: "Cover and steam on low heat",
        phase: "Cook the rice",
        instruction:
          "When it boils and the surface liquid begins to reduce, cover with a tight lid (place foil under the lid if it fits loosely). Reduce to the lowest heat and cook for 20–25 minutes without lifting the lid.",
        duration_minutes: 25,
        timer: { label: "Steam rice", seconds: 1500, auto_start_prompt: true },
        heat: "Lowest setting",
        sensory_cues: {
          sound: "Faint bubbling, then quiet",
          smell: "Rich, spiced steam; a slight toasted smell at the end means it is done",
        },
        common_mistake: "Lifting the lid often — steam escapes and the rice cooks unevenly.",
        pro_tip: "If your stove runs hot, place a flat pan (tawa) under the pot to prevent burning.",
        checkpoint: "Grains are tender, separate and all liquid is absorbed.",
      },
      {
        step_number: 9,
        title: "Rest, then fluff",
        phase: "Finish",
        instruction:
          "Turn off the heat and leave covered for 10 minutes. Then fluff gently with a fork from the edges toward the centre, mixing beef and potatoes through.",
        duration_minutes: 10,
        timer: { label: "Rest", seconds: 600, auto_start_prompt: true },
        pro_tip: "Resting lets the grains firm up and the moisture even out.",
      },
      {
        step_number: 10,
        title: "Serve hot with kachumbari",
        phase: "Serve",
        instruction:
          "Pile pilau onto a platter, top with extra fried onions if you like, and serve with fresh kachumbari and pili pili on the side.",
        duration_minutes: 2,
      },
    ],
  },
  troubleshooting: [
    {
      problem: "Rice is mushy",
      cause: "Too much liquid, lid lifted, stirred too much, or rice not washed",
      fix: "Use 1:2 rice to broth, wash rice well, avoid stirring after covering. Spread on a tray for 5 minutes to dry slightly.",
    },
    {
      problem: "Rice is hard or undercooked",
      cause: "Not enough liquid or heat too low",
      fix: "Add ½ cup hot broth, cover tightly, steam 5–10 more minutes.",
    },
    {
      problem: "Rice is burning at the bottom",
      cause: "Heat too high or thin pot",
      fix: "Lower heat immediately, put a pan under the pot, and do not scrape burnt layer into the rice.",
    },
    {
      problem: "Pilau is pale and bland",
      cause: "Onions under-browned or too little salt/spice",
      fix: "Brown onions longer next time; adjust salt in the broth before adding rice.",
    },
    {
      problem: "Beef is tough",
      cause: "Not boiled long enough or cooked too fast",
      fix: "Simmer gently; extend boiling 15–30 minutes for tougher cuts.",
    },
    {
      problem: "Bitter taste",
      cause: "Burnt onions or spices",
      fix: "Keep heat moderate and stir often when frying the spices.",
    },
  ],
  variations: [
    {
      variant_type: "Traditional_Village",
      name: "Classic beef pilau",
      note: "The version on this page.",
    },
    {
      variant_type: "Diaspora_Quick",
      name: "Quick pilau (45 minutes)",
      changes: [
        "Use a pressure cooker for the beef",
        "Use pre-ground pilau masala",
        "Use basmati rice",
      ],
    },
    {
      variant_type: "Health_Conscious",
      name: "Chicken pilau with brown rice",
      changes: [
        "Use skinless chicken thighs",
        "Reduce oil to ¼ cup",
        "Use brown rice: increase liquid ~½ cup and steam 10–15 minutes longer",
      ],
    },
    {
      variant_type: "Traditional_Village",
      name: "Vegetarian pilau",
      changes: [
        "Replace beef with potatoes, carrots and green peas",
        "Use vegetable stock",
        "Shorten cooking to rice time only",
      ],
    },
    {
      variant_type: "Fusion",
      name: "Pilau with coconut milk",
      changes: ["Replace 1 cup of broth with thick coconut milk for coastal richness"],
    },
  ],
  serving_and_storage: {
    serving_suggestions: [
      "Kachumbari",
      "Pili pili",
      "Sliced avocado",
      "Fresh banana (Kenyan coast favourite)",
      "Fried onions on top",
    ],
    make_ahead: "Boil the beef and keep the broth up to 2 days ahead in the fridge.",
    storage: {
      cooling: "Cool rice within 1 hour of cooking.",
      fridge: "Airtight container up to 2 days.",
      freezer: "Freeze portions up to 1 month.",
      reheating:
        "Sprinkle with a little water, cover and microwave or steam until piping hot. Reheat only once.",
    },
  },
  nutrition: {
    per_serving: { calories: 640, protein_g: 32, carbs_g: 78, fats_g: 22 },
    is_estimate: true,
    disclaimer: "Estimated values. Actual nutrition varies by ingredients and portion size.",
  },
};
