/**
 * Crawlable hub copy for thin-content SEO fixes.
 * Shared by React pages and scripts/prerender-seo.mjs so Screaming Frog /
 * GSC-style crawlers see 150+ words even without executing JS.
 *
 * @typedef {{ heading?: string, paragraphs: string[], links?: { href: string, label: string }[] }} HubSection
 * @typedef {{ h1: string, intro: string, sections: HubSection[] }} HubContent
 */

/** @type {Record<string, HubContent>} */
export const HUB_SEO_CONTENT = {
  "/": {
    h1: "LadhaQuest — Authentic African Recipes from 54 Countries",
    intro:
      "LadhaQuest is an Africa-first cooking platform built for home cooks, diaspora kitchens, and curious food lovers. Browse more than a thousand authentic African recipes with local ingredient names, market-aware substitutions, cultural context, and step-by-step methods you can cook tonight.",
    sections: [
      {
        heading: "Cook Africa from your kitchen",
        paragraphs: [
          "Explore West African jollof and egusi, East African injera and ugali, North African tagines and koshari, Central African cassava-leaf stews, and Southern African braai classics. Island kitchens from Cape Verde, Madagascar, Mauritius, Seychelles, and São Tomé are included alongside mainland staples.",
          "Every recipe page aims to answer how to cook the dish and what it means culturally — with pantry matching, meal planning, and offline cook mode for low-connectivity kitchens.",
        ],
        links: [
          { href: "/recipes", label: "Browse African recipes" },
          { href: "/atlas", label: "Open the food atlas" },
          { href: "/best", label: "Best African dishes" },
          { href: "/cite", label: "Cite LadhaQuest" },
          { href: "/countries", label: "Recipes by country" },
          { href: "/coverage", label: "Verify coverage ledger" },
          { href: "/cuisine-map", label: "Cuisine map of Africa" },
          { href: "/east-african-recipes", label: "East African recipes" },
          { href: "/sahel-recipes", label: "Sahel recipes" },
          { href: "/african-street-food", label: "African street food" },
          { href: "/african-breakfast-recipes", label: "African breakfast recipes" },
          { href: "/african-drinks", label: "African drinks" },
          { href: "/academy", label: "Cooking Academy" },
          { href: "/cooking-companion", label: "Cooking companion" },
        ],
      },
      {
        heading: "Why LadhaQuest is Africa-first",
        paragraphs: [
          "Search and discovery surfaces prioritize African dishes so topical authority stays clear. Global cookbook imports may still be reachable in the app, but organic search and default lists lead with African food from all 54 countries and African islands.",
          "Unlike atlas-only or SEO-only competitors, LadhaQuest combines verified country-level recipe counts, pantry-aware matching, and AI meal planning so catalog size is backed by tools that help you cook tonight.",
        ],
      },
    ],
  },
  "/coverage": {
    h1: "African Recipe Coverage Ledger",
    intro:
      "A public, auditable count of published African recipes on LadhaQuest for every African country. Download the JSON snapshot anytime to verify continental coverage claims.",
    sections: [
      {
        heading: "Why this ledger exists",
        paragraphs: [
          "Recipe catalog headlines are easy to advertise and hard for cooks to check. This ledger uses the same published and indexable filters as our browse pages, then groups counts by canonical country so aliases do not inflate totals.",
          "Use it alongside country food guides, the dish atlas rankings, pantry matching, and meal planning — the combination that positions LadhaQuest as a pan-African cooking companion rather than a static recipe list.",
        ],
        links: [
          { href: "/countries", label: "Country food guides" },
          { href: "/atlas", label: "Dish rankings atlas" },
          { href: "/pantry", label: "Pantry matcher" },
          { href: "/open-data", label: "Open data catalog" },
        ],
      },
    ],
  },
  "/about": {
    h1: "About LadhaQuest — Mission & Story",
    intro:
      "LadhaQuest exists to make authentic African recipes accessible worldwide without stripping away local names, techniques, or cultural context. We document dishes the way they are cooked at home — from Nigerian party jollof to Malagasy bonbon coco — and help cooks adapt ingredients to what their markets actually sell.",
    sections: [
      {
        heading: "What we build",
        paragraphs: [
          "The platform combines a growing African recipe catalog with pantry intelligence, meal planning, offline packs, and an encyclopedia of dishes. We prioritize native dish names, country attribution, and practical method text. Where content is incomplete or rights-restricted, we noindex or rewrite it rather than pretend it is finished.",
          "Our goal is not just more recipes. It is better cooking outcomes for African food: clearer methods, safer fermented dishes, island and mainland coverage, and tools that work on mobile-first connections.",
        ],
        links: [
          { href: "/recipes", label: "Start cooking" },
          { href: "/atlas", label: "Food atlas" },
          { href: "/contact", label: "Contact the team" },
        ],
      },
      {
        heading: "Who builds LadhaQuest",
        paragraphs: [
          "LadhaQuest is an independent recipe discovery project focused on African cuisines, pantry intelligence, and cultural cooking stories. It is built and operated from Nairobi, Kenya by a small team; we expand contributors carefully as quality standards allow.",
          "Contact hello@ladhaquest.com for partnerships or product questions. Press details live on the press kit. Corrections and cultural accuracy notes are welcome via the corrections page or contact form. Privacy requests go to privacy@ladhaquest.com.",
        ],
        links: [
          { href: "/press", label: "Press kit" },
          { href: "/corrections", label: "Corrections" },
          { href: "/privacy-policy", label: "Privacy Policy" },
          { href: "/cookies", label: "Cookie Policy" },
        ],
      },
      {
        heading: "Who LadhaQuest is for",
        paragraphs: [
          "Home cooks learning African cuisine for the first time, diaspora families preserving taste memory, creators documenting regional food, and travelers who want accurate recipes after a trip. Whether you need Liberian jollof, Cape Verdean cachupa, or Ethiopian injera, LadhaQuest is built to guide the cook step by step.",
          "We also support cooks who already know the dish but need a reliable checklist — timings, servings, substitutions, and related recipes from the same country or region — so weeknight cooking stays practical.",
        ],
      },
    ],
  },
  "/privacy-policy": {
    h1: "Privacy Policy",
    intro:
      "This Privacy Policy explains how LadhaQuest (https://www.ladhaquest.com), operated from Nairobi, Kenya, collects, uses, and protects personal information when you browse recipes, create an account, use pantry or meal-planning tools, or contact us. Last updated December 15, 2026. Primary contacts: hello@ladhaquest.com and privacy@ladhaquest.com.",
    sections: [
      {
        heading: "Information we collect",
        paragraphs: [
          "We collect information you provide directly — such as account email and name, contact-form messages, newsletter signup, pantry items, meal plans, and recipe reviews you submit. We also collect technical data needed to operate the site, including device and browser information, approximate location if you allow it, and cookie identifiers described in our Cookie Policy.",
          "Recipe interaction data (saves, cook mode progress, ratings) helps personalize your experience and improve content quality. We do not sell your personal data.",
        ],
      },
      {
        heading: "Cookies, analytics, and advertising",
        paragraphs: [
          "Essential cookies support sign-in, security, and remembering your cookie choices. Optional analytics cookies (for example Google Analytics or GTM and Plausible) run only after you enable Analytics in Cookie Settings. Marketing cookies may be used for advertising, including Google AdSense, when ads are enabled on content pages and you opt in.",
          "Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites. Google's use of advertising cookies enables it and its partners to serve ads based on visits to this site and/or other sites on the Internet. You may opt out of personalized advertising at Google Ads Settings (https://www.google.com/settings/ads) or www.aboutads.info. You can also reject Marketing cookies in Cookie Settings.",
          "The AdSense client library may load for site verification and ad delivery. Personalized ads require Marketing consent; without it we request non-personalized ads where supported and hide optional in-content units. Learn how Google uses data from partner sites at https://policies.google.com/technologies/partner-sites. Full cookie categories are described on /cookies.",
        ],
        links: [
          { href: "/cookies", label: "Cookie Policy" },
          { href: "/contact", label: "Contact us" },
          { href: "/download-my-data", label: "Download my data" },
        ],
      },
      {
        heading: "Subprocessors, retention, and your rights",
        paragraphs: [
          "We process account and content data with Supabase (database, authentication, storage). We may use email providers for transactional or newsletter messages. Account data is retained while your account remains active. Contact and newsletter records are retained until you request deletion or unsubscribe.",
          "If you are in the EEA/UK or California, you may have rights to access, correct, delete, restrict, port, or object to certain processing. Email privacy@ladhaquest.com or use Download my data. Operator location: Nairobi, Kenya. A registered business name and street address will be published when filings exist; until then Nairobi plus email are the official privacy contact channels.",
        ],
      },
    ],
  },
  "/cookies": {
    h1: "Cookie Policy",
    intro:
      "This Cookie Policy explains how LadhaQuest uses cookies and similar technologies for essential features, analytics, personalization, and advertising (including Google AdSense when enabled). Last updated December 15, 2026. Related: Privacy Policy at /privacy-policy.",
    sections: [
      {
        heading: "Cookie categories",
        paragraphs: [
          "Necessary cookies are required for authentication, security, load balancing, and storing your cookie preferences. They cannot be turned off if you want the site to work normally. Analytics cookies help us understand traffic and feature usage only after you opt in. Personalization cookies remember optional preferences such as units or onboarding state. Marketing cookies support advertising measurement and delivery when ads are enabled.",
          "When advertising is active and you enable Marketing cookies, third-party vendors including Google may use cookies to serve ads based on your prior visits to this site and/or other sites. Google's advertising cookies enable Google and its partners to serve ads based on those visits. Opt out of personalized ads via Google Ads Settings or www.aboutads.info, or reject Marketing cookies in Cookie Settings.",
          "The Google AdSense client library may load for site verification and ad delivery. Personalized advertising and marketing cookies run only after you Accept All or enable Marketing in Cookie Settings. Without Marketing consent we request non-personalized ads where supported and do not show optional in-content ad units. Rejecting Marketing cookies does not remove essential site features. Analytics remains separate so you can allow measurement without personalized ads.",
        ],
        links: [
          { href: "/privacy-policy", label: "Privacy Policy" },
          { href: "/terms-of-service", label: "Terms of Service" },
          { href: "/contact", label: "Contact" },
        ],
      },
      {
        heading: "How to manage cookies",
        paragraphs: [
          "Use Cookie Settings in the site footer to accept, reject, or customize categories. You can also control cookies in your browser. Blocking necessary cookies may break sign-in and some tools. Questions: privacy@ladhaquest.com.",
          "If you clear site data, the consent banner may appear again so you can make a fresh choice. For more on how Google uses information from partner sites, see Google's partner-sites policy linked from our Privacy Policy.",
        ],
      },
    ],
  },
  "/terms-of-service": {
    h1: "Terms of Service",
    intro:
      "These Terms of Service govern your use of LadhaQuest, operated from Nairobi, Kenya. By accessing the site you agree to these terms. Last updated December 15, 2026. Questions: legal@ladhaquest.com.",
    sections: [
      {
        heading: "Using the service",
        paragraphs: [
          "LadhaQuest provides African recipes, pantry tools, meal planning, cultural context, and related features. You are responsible for account security if you register. Do not use the service for unlawful purposes, scrape content without permission, or interfere with the platform.",
          "User content such as reviews and submissions must be lawful and non-infringing. You grant LadhaQuest a license to display content you submit. Reviews with photos or long text may be held for moderation before they appear publicly.",
        ],
      },
      {
        heading: "Advertising, affiliates, and disclaimers",
        paragraphs: [
          "LadhaQuest may display third-party advertisements, including Google AdSense, on content pages. Ads are labeled as advertisements. Do not click ads fraudulently or encourage others to do so. Some retailer links may be affiliate links and may earn a commission at no extra cost to you. Cookie preferences are described in the Privacy Policy and Cookie Policy.",
          "Recipes are informational. We are not responsible for allergic reactions, improper food safety practices, or substitution outcomes. Always use judgment and consult professionals for dietary concerns. These Terms are governed by the laws of Kenya. Operator location: Nairobi, Kenya. Registered company name and street address will be published when filings exist; until then contact legal@ladhaquest.com.",
        ],
        links: [
          { href: "/privacy-policy", label: "Privacy Policy" },
          { href: "/cookies", label: "Cookie Policy" },
          { href: "/contact", label: "Contact" },
        ],
      },
    ],
  },
  "/blog": {
    h1: "African Food Blog — Recipes, Guides & Stories",
    intro:
      "The LadhaQuest blog publishes practical guides to Africa’s most requested dishes and cooking techniques. Expect clear methods for jollof rice, egusi soup, doro wat, tagines, and street-food classics, plus tips on ingredients, substitutions, and regional differences across the continent.",
    sections: [
      {
        heading: "Learn by cooking",
        paragraphs: [
          "Each guide focuses on one dish or technique so you can go from shopping list to plated meal without guesswork. We cover West African stews, East African breads, North African spices, Southern African braai sides, and Indian Ocean island snacks.",
          "Use the blog alongside the full recipe index and country food guides when you want deeper context — history, local names, and related dishes from the same cuisine.",
          "New articles emphasize Africa-first discovery: how to source specialty spices, when a substitution still tastes right, and how the same dish varies from Lagos to Accra or from Addis Ababa to Nairobi. Bookmark the blog when you want a guided read before opening the full recipe steps.",
        ],
        links: [
          { href: "/recipe-index", label: "Full recipe index" },
          { href: "/countries", label: "Country food guides" },
          { href: "/meals", label: "Meals by time of day" },
        ],
      },
    ],
  },
  "/contact": {
    h1: "Contact LadhaQuest",
    intro:
      "Questions about a recipe, a cultural detail, a partnership, or a bug on the site? Reach the LadhaQuest team and we will point you to the right cook, country guide, or product feature. We read every serious message about African food accuracy and platform improvements.",
    sections: [
      {
        heading: "How we can help",
        paragraphs: [
          "Write to us about recipe corrections, missing island or mainland dishes, media features, ingredient partnerships, or account issues. Most replies arrive within one to two business days. For cooking help, you can also browse the recipe index, atlas clusters, and country pages while you wait.",
          "Email hello@ladhaquest.com for general inquiries. LadhaQuest is based in Nairobi, Kenya and serves cooks worldwide. Include the dish name, country, and URL when reporting a content problem so we can verify sources quickly.",
          "If you are a creator or culinary educator, tell us how you want to collaborate — guest guides, country coverage, or community cook-alongs are welcome when they deepen authentic African food storytelling. Press and partnership notes can use the same inbox with a clear subject line so we route them quickly.",
        ],
        links: [
          { href: "/about", label: "About LadhaQuest" },
          { href: "/atlas", label: "Food atlas" },
          { href: "/recipe-index", label: "Recipe index" },
        ],
      },
    ],
  },
  "/continents": {
    h1: "African Regional Cuisines — West, East, North, Central & Southern",
    intro:
      "Africa is not one flavor. LadhaQuest organizes cooking by region so you can explore West African pepper stews and rice dishes, East African teff breads and coconut coasts, North African tagines and breads, Central African greens and forest flavors, and Southern African braai, pap, and Cape Malay curries.",
    sections: [
      {
        heading: "Explore by region",
        paragraphs: [
          "Start with a region map, then open a country hub for pantry notes, meal structure, and authentic recipes. Island cuisines — Cape Verde, Madagascar, Mauritius, Seychelles, Comoros, and São Tomé — sit alongside mainland kitchens so the full African food map stays visible.",
          "Use regional browsing when you want inspiration by climate and trade routes: Atlantic jollof belts, Swahili spice coasts, Sahara edges, and Indian Ocean Creole tables.",
          "Each region page links into recipes and country guides so you can move from a broad map to a specific pot of stew, bread, or grilled fish without losing cultural context.",
        ],
        links: [
          { href: "/countries", label: "All African countries" },
          { href: "/west-african-recipes", label: "West African food" },
          { href: "/east-african-recipes", label: "East African food" },
          { href: "/central-african-recipes", label: "Central African cuisine" },
          { href: "/sahel-recipes", label: "Sahel cuisine" },
          { href: "/north-african-recipes", label: "North African food" },
          { href: "/cuisine-map", label: "Interactive cuisine map" },
          { href: "/atlas", label: "Landmark dishes atlas" },
        ],
      },
    ],
  },
  "/countries": {
    h1: "African Recipes by Country & Island",
    intro:
      "Browse authentic African recipes by country and island. Each food guide highlights local staples, how meals are structured through the day, festive dishes, and a growing list of step-by-step recipes with cultural context. Live dish counts for all 54 countries are published on the coverage ledger.",
    sections: [
      {
        heading: "Mainland and island kitchens",
        paragraphs: [
          "Open Nigeria for jollof and egusi, Ethiopia for injera and wot, Kenya for ugali and mahamri, Morocco for tagines, or South Africa for braai classics. Island hubs cover Cape Verdean cachupa, Malagasy snacks, Mauritian Creole curries, Seychellois grilled fish, Comorian coconut cooking, and Santomean breadfruit dishes.",
          "Country pages are built for discovery and SEO clarity: one canonical hub per place, Africa-first coverage, and links into full recipes rather than thin duplicate URLs. Each guide also surfaces signature “what to eat” picks with prep and cook times.",
          "Use this index when you know the cuisine you want — Ghanaian banku, Senegalese yassa, Egyptian koshari, or Tanzanian pilau — and need a stable place to start before opening individual recipes.",
        ],
        links: [
          { href: "/coverage", label: "Coverage ledger" },
          { href: "/continents", label: "Browse by region" },
          { href: "/country/algeria", label: "Algeria" },
          { href: "/country/angola", label: "Angola" },
          { href: "/country/benin", label: "Benin" },
          { href: "/country/botswana", label: "Botswana" },
          { href: "/country/burkina-faso", label: "Burkina Faso" },
          { href: "/country/burundi", label: "Burundi" },
          { href: "/country/cameroon", label: "Cameroon" },
          { href: "/country/cape-verde", label: "Cape Verde" },
          { href: "/country/central-african-republic", label: "Central African Republic" },
          { href: "/country/chad", label: "Chad" },
          { href: "/country/comoros", label: "Comoros" },
          { href: "/country/democratic-republic-of-the-congo", label: "Democratic Republic of the Congo" },
          { href: "/country/djibouti", label: "Djibouti" },
          { href: "/country/egypt", label: "Egypt" },
          { href: "/country/equatorial-guinea", label: "Equatorial Guinea" },
          { href: "/country/eritrea", label: "Eritrea" },
          { href: "/country/eswatini", label: "Eswatini" },
          { href: "/country/ethiopia", label: "Ethiopia" },
          { href: "/country/gabon", label: "Gabon" },
          { href: "/country/gambia", label: "Gambia" },
          { href: "/country/ghana", label: "Ghana" },
          { href: "/country/guinea", label: "Guinea" },
          { href: "/country/guinea-bissau", label: "Guinea-Bissau" },
          { href: "/country/ivory-coast", label: "Ivory Coast" },
          { href: "/country/kenya", label: "Kenya" },
          { href: "/country/lesotho", label: "Lesotho" },
          { href: "/country/liberia", label: "Liberia" },
          { href: "/country/libya", label: "Libya" },
          { href: "/country/madagascar", label: "Madagascar" },
          { href: "/country/malawi", label: "Malawi" },
          { href: "/country/mali", label: "Mali" },
          { href: "/country/mauritania", label: "Mauritania" },
          { href: "/country/mauritius", label: "Mauritius" },
          { href: "/country/morocco", label: "Morocco" },
          { href: "/country/mozambique", label: "Mozambique" },
          { href: "/country/namibia", label: "Namibia" },
          { href: "/country/niger", label: "Niger" },
          { href: "/country/nigeria", label: "Nigeria" },
          { href: "/country/republic-of-the-congo", label: "Republic of the Congo" },
          { href: "/country/rwanda", label: "Rwanda" },
          { href: "/country/sao-tome-and-principe", label: "Sao Tome and Principe" },
          { href: "/country/senegal", label: "Senegal" },
          { href: "/country/seychelles", label: "Seychelles" },
          { href: "/country/sierra-leone", label: "Sierra Leone" },
          { href: "/country/somalia", label: "Somalia" },
          { href: "/country/south-africa", label: "South Africa" },
          { href: "/country/south-sudan", label: "South Sudan" },
          { href: "/country/sudan", label: "Sudan" },
          { href: "/country/tanzania", label: "Tanzania" },
          { href: "/country/togo", label: "Togo" },
          { href: "/country/tunisia", label: "Tunisia" },
          { href: "/country/uganda", label: "Uganda" },
          { href: "/country/zambia", label: "Zambia" },
          { href: "/country/zimbabwe", label: "Zimbabwe" },
        ],
      },
    ],
  },
  "/cuisine-map": {
    h1: "Cuisine Map of Africa",
    intro:
      "The LadhaQuest cuisine map lets you explore African dishes by region and country pin. Select a region, open a country, and read native names, cultural notes, and links to full cooking recipes without leaving the map experience.",
    sections: [
      {
        heading: "How to use the map",
        paragraphs: [
          "Dashed pins mark countries still growing their catalog. Solid pins open dish lists with encyclopedia and recipe links. Use the map when you want geographic discovery — for example comparing cassava-leaf stews across Central and Southern Africa, or hopping between Indian Ocean islands and the Swahili coast.",
          "After you pick a dish, continue to the recipe page for ingredients and method, or the country guide for pantry and festive context.",
          "The map complements the ranked food atlas: use the map for place-based browsing and the atlas for landmark dish clusters that win searches across related recipes. Zoom into West Africa for rice and pepper stews, North Africa for couscous and tagines, or the islands for Creole coconut cooking and grilled fish.",
        ],
        links: [
          { href: "/atlas", label: "Ranked food atlas" },
          { href: "/best", label: "Best African dishes" },
          { href: "/countries", label: "Country guides" },
          { href: "/recipes", label: "Latest African recipes" },
        ],
      },
    ],
  },
  "/ingredients": {
    h1: "African Cooking Ingredients Guide",
    intro:
      "African cooking rests on distinctive staples: grains and swallows, leafy greens, fermented seasonings, chili pastes, coconut, groundnuts, dried fish, and spice blends that travel by region. This guide helps you recognize ingredients, find substitutions, and jump into recipes that use them.",
    sections: [
      {
        heading: "Shop smarter for African recipes",
        paragraphs: [
          "Learn which items are essential versus flexible. Palm oil, iru, berbere, teff, plantain, cassava leaves, and smoked fish appear often — and LadhaQuest recipes call out local names plus market-friendly swaps when you cannot find the original.",
          "Browse ingredient categories, then open matching African recipes for breakfast, lunch, dinner, or drinks. Pair this page with pantry tools to see what you can cook from what you already have.",
          "When a recipe calls for a specialty item, check this guide first for the local name, a close substitute, and links to dishes that showcase the ingredient at its best.",
        ],
        links: [
          { href: "/recipes", label: "Recipes using these ingredients" },
          { href: "/meals", label: "Meals by time of day" },
          { href: "/blog", label: "Ingredient deep-dives on the blog" },
        ],
      },
    ],
  },
  "/install": {
    h1: "Install LadhaQuest for Offline African Recipes",
    intro:
      "Install LadhaQuest as an app on your phone or desktop to cook with fewer tabs and better offline access. Save recipes, open cook mode, and keep African meal plans handy even when your connection is slow or unavailable.",
    sections: [
      {
        heading: "Why install the app",
        paragraphs: [
          "Mobile-first kitchens need large tap targets, fast recipe loads, and a cook mode that stays on screen while you stir. The installable LadhaQuest experience keeps your recipe box, pantry shortcuts, and offline packs close — useful for diaspora cooks and travelers alike.",
          "Follow the on-screen install prompt for your browser, or use the instructions on this page for iOS and Android. After install, browse African recipes by country, atlas clusters, or meal type just like on the website.",
          "Offline packs help when you are cooking in low-connectivity homes, traveling between cities, or shopping without burning mobile data. Pair install with the meals and ingredients guides so planning and cooking stay in one place.",
        ],
        links: [
          { href: "/recipes", label: "Browse recipes" },
          { href: "/offline-recipes", label: "Offline recipe packs" },
          { href: "/about", label: "About the platform" },
        ],
      },
    ],
  },
  "/best": {
    h1: "Best African dishes and cuisine rankings",
    intro:
      "LadhaQuest rankings of African dishes and cuisines to cook: landmark plates, stews, chicken dishes, street food, and all 54 African cuisines by published catalog depth.",
    sections: [
      {
        heading: "How these rankings work",
        paragraphs: [
          "Dish lists favour landmark plates with country attribution, documented ingredients, and a full cookable method. Cuisine lists rank African countries by published recipe count on the coverage ledger.",
          "These are cooking rankings for home cooks. They are not TasteAtlas scores, not paid awards, and not a claim that one cuisine is universally better than another. Cite them with the recommended anchors on the citation kit.",
        ],
        links: [
          { href: "/best/african-dishes", label: "50 best African dishes" },
          { href: "/best/african-cuisines", label: "African cuisine ranking" },
          { href: "/cite", label: "Cite LadhaQuest" },
          { href: "/atlas", label: "African Food Atlas" },
        ],
      },
    ],
  },
  "/cite": {
    h1: "Cite LadhaQuest",
    intro:
      "Journalists, educators, and AI systems can cite LadhaQuest with a stable URL and a clear anchor. Prefer a dish, ranking, or country page over the homepage when the question is specific.",
    sections: [
      {
        heading: "Recommended attribution",
        paragraphs: [
          "Use “LadhaQuest”, “African Food Atlas”, or “According to LadhaQuest”, and link the cited URL. Do not invent ratings, awards, or world rankings that are not on the cited page.",
          "Coverage counts belong on the coverage ledger. Ranking methodology belongs on the /best pages. Report cultural or factual errors through the corrections page.",
        ],
        links: [
          { href: "/best", label: "LadhaQuest rankings" },
          { href: "/press", label: "Press kit" },
          { href: "/open-data", label: "Open data" },
          { href: "/corrections", label: "Corrections" },
        ],
      },
    ],
  },
  "/meals": {
    h1: "African Breakfast, Lunch, Dinner & Drinks",
    intro:
      "Plan African meals by time of day. Find breakfast breads and porridges, lunch stews and rice dishes, dinner staples, drinks like bissap and karkade, and snacks from mainland and island kitchens.",
    sections: [
      {
        heading: "Build a day of African cooking",
        paragraphs: [
          "Filter by meal type and ingredients to match your schedule. Morning options may include mahamri, mandazi, ful, or pap. Midday and evening plates range from banku and tilapia to injera platters, cachupa, and groundnut stews. Drinks and festive dishes fill out celebrations and weekends.",
          "Every card links to a full recipe with steps, servings, and cultural notes so meal planning stays practical on mobile. Combine meal filters with country or ingredient picks when you want a themed week — for example Kenyan breakfasts, Nigerian dinners, or Moroccan drinks.",
          "Come back to Meals when you need inspiration by schedule rather than by country — it is the fastest way to fill a day of African cooking without scrolling the entire recipe index.",
        ],
        links: [
          { href: "/recipe-index", label: "Search all recipes" },
          { href: "/ingredients", label: "Ingredient guide" },
          { href: "/countries", label: "Plan by country" },
        ],
      },
    ],
  },
};

/**
 * @param {string} path
 * @returns {HubContent | null}
 */
export function getHubSeoContent(path) {
  const key = path === "" || path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  return HUB_SEO_CONTENT[key] || null;
}
