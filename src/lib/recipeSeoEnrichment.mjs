/**
 * Week 2 SEO enrichment: visible FAQs + curated internal links for page-2 /
 * high-impression recipes. Source of truth for React + prerender-seo.
 *
 * FAQPage JSON-LD must only emit when these FAQs are visible on the page.
 */
import { canonicalRecipeSlug, recipeStorageSlug } from "./recipeSlugAliases.mjs";
import { canonicalizeInternalHref } from "./publicInternalHref.mjs";

/**
 * @typedef {{ q: string, a: string }} FaqItem
 * @typedef {{ href: string, label: string }} InternalLink
 * @typedef {{
 *   faqs: FaqItem[],
 *   internalLinks: InternalLink[],
 *   dishSlug?: string,
 *   keyPhrases?: string[],
 * }} RecipeEnrichment
 */

/** @type {Record<string, RecipeEnrichment>} */
export const RECIPE_SEO_ENRICHMENT = {
  // --- Bing AI citations + question queries (Bing Webmaster, Dec 27 2026) ---
  "boo-stew-uganda": {
    dishSlug: "boo-stew-uganda",
    keyPhrases: ["boo stew recipe", "boo acholi dish", "Ugandan cowpea leaf stew", "Acholi boo"],
    faqs: [
      {
        q: "What is boo stew?",
        a: "Boo is the Acholi name for cowpea leaves. Boo stew is a northern Ugandan dish of chopped cowpea leaves simmered with roasted groundnut (peanut) paste, onion, and tomato until thick and creamy.",
      },
      {
        q: "What is boo stew served with?",
        a: "Traditionally millet bread (kalo) or posho made from maize meal. Tear off a piece of the starch and use it to scoop the stew.",
      },
      {
        q: "Can I use frozen or dried cowpea leaves?",
        a: "Yes. Thaw frozen leaves and squeeze out excess water. Soak dried leaves until soft, then simmer them a little longer until tender before adding the groundnut paste.",
      },
      {
        q: "Is boo stew vegan and how nutritious is it?",
        a: "As written it is vegan: leaves, groundnut paste, vegetables, and oil. LadhaQuest estimates about 450 kcal and 20 g protein per serving, mostly from the groundnut paste.",
      },
    ],
    internalLinks: [
      { href: "/country/uganda", label: "Ugandan recipes" },
      { href: "/recipe/queen-cake-uganda", label: "Ugandan queen cake" },
      { href: "/recipe/bean-stew-uganda", label: "Ugandan bean stew" },
      { href: "/recipe/cassava-groundnut-uganda", label: "Cassava with groundnut paste" },
      { href: "/recipe/ifisashi-zambia", label: "Ifisashi (Zambian peanut greens)" },
      { href: "/east-african-recipes", label: "East African recipes" },
    ],
  },
  "queen-cake-uganda": {
    dishSlug: "queen-cake-uganda",
    keyPhrases: ["ugandan queen cake", "queens cake uganda", "queen cakes recipe"],
    faqs: [
      {
        q: "What is a Ugandan queen cake?",
        a: "Queen cakes are small butter sponge cakes, similar to fairy cakes or plain cupcakes, flavoured with vanilla and often lemon zest. They are sold in Ugandan shops and cafés as a tea-time snack.",
      },
      {
        q: "How are queen cakes different from cupcakes?",
        a: "They are usually left unfrosted and baked in small tins or paper cases, so the buttery sponge itself is the treat.",
      },
      {
        q: "What do Ugandans eat with queen cakes?",
        a: "Most often a cup of tea (milky chai) or a soda, as a mid-morning or afternoon snack.",
      },
    ],
    internalLinks: [
      { href: "/country/uganda", label: "Ugandan recipes" },
      { href: "/recipe/boo-stew-uganda", label: "Boo stew" },
      { href: "/recipe/mandazi-ke", label: "Mandazi" },
      { href: "/recipe/mahamri-kenya", label: "Mahamri" },
      { href: "/east-african-recipes", label: "East African recipes" },
    ],
  },
  "somali-biryani-somalia": {
    dishSlug: "somali-biryani-somalia",
    keyPhrases: ["somali biryani", "do somalis have biryani", "bariis iskukaris"],
    faqs: [
      {
        q: "Do Somalis eat biryani?",
        a: "Yes. Somali biryani, closely related to bariis iskukaris (\"mixed rice\"), is spiced rice cooked with goat or lamb and served at family meals, weddings, and Eid.",
      },
      {
        q: "How is Somali biryani different from Indian biryani?",
        a: "It is usually a more rustic one-pot dish rather than layered and sealed. The flavour comes from xawaash-style spices such as cumin, cardamom, cinnamon, cloves, and black pepper, with raisins and boiled eggs on top.",
      },
      {
        q: "What do you serve with Somali biryani?",
        a: "Many Somali families serve rice with a banana on the side and a hot green chili sauce (basbaas), plus a simple salad.",
      },
    ],
    internalLinks: [
      { href: "/country/somalia", label: "Somali recipes" },
      { href: "/recipe/sambusa", label: "Somali sambusa" },
      { href: "/recipe/baasto-somalia", label: "Somali baasto" },
      { href: "/recipe/sabaayad-somalia", label: "Sabaayad flatbread" },
      { href: "/recipe/xalwo-somalia", label: "Xalwo" },
    ],
  },
  "ingoho-luhya-chicken-kenya": {
    dishSlug: "ingoho-luhya-chicken-kenya",
    keyPhrases: ["ingoho recipe", "ingoho chicken recipe kenya", "Luhya chicken"],
    faqs: [
      {
        q: "What is ingoho?",
        a: "Ingoho is the Luhya word for chicken. In western Kenya the dish is a free-range (kienyeji) chicken stew cooked for honoured guests and celebrations.",
      },
      {
        q: "Can I use a store-bought chicken instead of kienyeji chicken?",
        a: "Yes, but reduce the cooking time. Free-range village chicken is tougher and is usually boiled until tender before it is stewed; a broiler needs only a short simmer.",
      },
      {
        q: "What is ingoho served with?",
        a: "Ugali (obusuma in Luhya) and traditional greens are the classic partners.",
      },
    ],
    internalLinks: [
      { href: "/country/kenya", label: "Kenyan recipes" },
      { href: "/recipe/sukuma-wiki-kenya", label: "Sukuma wiki" },
      { href: "/recipe/chapati", label: "Kenyan chapati" },
      { href: "/recipe/nyama-choma", label: "Nyama choma" },
      { href: "/east-african-recipes", label: "East African recipes" },
    ],
  },
  "kitfo-leb-leb-ethiopia": {
    dishSlug: "kitfo-leb-leb-ethiopia",
    keyPhrases: ["kitfo leb leb", "lightly cooked kitfo", "Ethiopian kitfo"],
    faqs: [
      {
        q: "What does leb leb mean for kitfo?",
        a: "Kitfo is ordered by doneness: tire (raw), leb leb (lightly warmed in spiced butter), or yebesele (fully cooked). Leb leb keeps the beef tender while taking the raw edge off.",
      },
      {
        q: "What is served with kitfo leb leb?",
        a: "Ayib (fresh Ethiopian cheese), gomen (collard greens), and injera or kocho, with extra mitmita on the side.",
      },
      {
        q: "Is lightly cooked kitfo safe to eat?",
        a: "Partly cooked beef carries some risk. Use very fresh beef from a trusted butcher, and cook it through (yebesele) for children, pregnant guests, or anyone with a weakened immune system.",
      },
    ],
    internalLinks: [
      { href: "/recipe/kitfo-ethiopia", label: "Classic kitfo" },
      { href: "/recipe/gomen-ethiopia", label: "Gomen" },
      { href: "/recipe/injera", label: "Injera" },
      { href: "/country/ethiopia", label: "Ethiopian recipes" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipe hub" },
    ],
  },
  "caldo-de-cabrito-guinea-bissau": {
    dishSlug: "caldo-de-cabrito-guinea-bissau",
    keyPhrases: ["caldo de cabrito", "Guinea-Bissau goat soup", "Bissau-Guinean food"],
    faqs: [
      {
        q: "What is caldo de cabrito?",
        a: "Caldo de cabrito means \"young goat broth\" in Portuguese. In Guinea-Bissau it is a goat soup with cassava, tomato, onion, garlic, scotch bonnet, and bay leaf.",
      },
      {
        q: "What is caldo de cabrito served with?",
        a: "Usually plain white rice, which soaks up the peppery broth.",
      },
      {
        q: "Can I use lamb or mutton instead of goat?",
        a: "Yes. Lamb shoulder or mutton works well; simmer until the meat is tender before adding the cassava so it does not turn to mush.",
      },
    ],
    internalLinks: [
      { href: "/country/guinea-bissau", label: "Guinea-Bissau recipes" },
      { href: "/recipe/caldo-de-mancarra-guinea-bissau", label: "Caldo de mancarra" },
      { href: "/recipe/caldo-branco-guinea-bissau", label: "Caldo branco" },
      { href: "/recipe/cachupa", label: "Cape Verdean cachupa" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
  },
  hssoua: {
    dishSlug: "hssoua",
    keyPhrases: ["hssoua", "Moroccan semolina porridge", "morocco porridge ingredients"],
    faqs: [
      {
        q: "What is hssoua?",
        a: "Hssoua (حسوة) is a Moroccan porridge-soup of fine semolina or barley grits cooked in milk or water, eaten for breakfast, on cold evenings, or at suhoor in Ramadan.",
      },
      {
        q: "What are the ingredients in Moroccan hssoua?",
        a: "The milk version needs fine semolina, whole milk, butter, honey, and a pinch of salt, with dates as an optional topping. Barley versions (hssoua belboula) use barley grits instead of semolina.",
      },
      {
        q: "How do you avoid lumps in hssoua?",
        a: "Heat the milk until steaming, then whisk the semolina in slowly and keep stirring on low heat for 10 to 15 minutes.",
      },
    ],
    internalLinks: [
      { href: "/country/morocco", label: "Moroccan recipes" },
      { href: "/recipe/harira-soup", label: "Harira" },
      { href: "/recipe/msemen-morocco", label: "Msemen" },
      { href: "/recipe/baghrir", label: "Baghrir" },
      { href: "/african-breakfast-recipes", label: "African breakfast recipes" },
    ],
  },
  "shiro-wat-ethiopia": {
    dishSlug: "shiro-wat-ethiopia",
    keyPhrases: ["shiro wat", "shiro wot", "shiro wat protein"],
    faqs: [
      {
        q: "Is shiro wat high in protein?",
        a: "It is a good plant-protein dish. LadhaQuest estimates about 18 g protein per serving from the chickpea flour, which is why shiro is a staple on Ethiopian Orthodox fasting days.",
      },
      {
        q: "What is shiro powder?",
        a: "Roasted chickpea (or broad bean) flour, usually pre-seasoned with garlic, ginger, and berbere. It dissolves into a smooth, thick stew when whisked into simmering water.",
      },
      {
        q: "Is shiro wat the same as shiro wot?",
        a: "Yes. Wat and wot are two spellings of the Amharic word for stew.",
      },
    ],
    internalLinks: [
      { href: "/recipe/injera", label: "Injera" },
      { href: "/recipe/misir-wat-ethiopia", label: "Misir wat" },
      { href: "/recipe/gomen-ethiopia", label: "Gomen" },
      { href: "/country/ethiopia", label: "Ethiopian recipes" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipe hub" },
    ],
  },
  "ifisashi-zambia": {
    dishSlug: "ifisashi-zambia",
    keyPhrases: ["ifisashi", "is ifisashi rich in protein", "Zambian peanut greens"],
    faqs: [
      {
        q: "Is ifisashi rich in protein?",
        a: "Moderately. LadhaQuest estimates about 8 g protein per serving, mostly from the groundnuts. Serve it with nshima and beans or fish for a higher-protein meal.",
      },
      {
        q: "Which greens are used for ifisashi?",
        a: "Pumpkin leaves (chibwabwa), sweet potato leaves (kalembula), rape, or other leafy greens. Spinach or kale work outside Zambia.",
      },
      {
        q: "Is ifisashi vegan?",
        a: "Yes. It is greens, groundnuts or peanut butter, tomato, onion, and salt.",
      },
    ],
    internalLinks: [
      { href: "/country/zambia", label: "Zambian recipes" },
      { href: "/recipe/chibwabwa-zambia", label: "Chibwabwa" },
      { href: "/recipe/kalembula-zambia", label: "Kalembula" },
      { href: "/recipe/katapa-zambia", label: "Katapa" },
      { href: "/recipe/boo-stew-uganda", label: "Boo stew (Uganda)" },
    ],
  },
  "chigumu-malawi": {
    dishSlug: "chigumu-malawi",
    keyPhrases: ["chigumu", "chigumu calories", "Malawian maize cake"],
    faqs: [
      {
        q: "How many calories are in chigumu?",
        a: "LadhaQuest estimates about 210 kcal per serving, mostly carbohydrate from the maize, banana, and sugar.",
      },
      {
        q: "What is chigumu made from?",
        a: "Fresh green maize grated off the cob, mashed ripe banana, a little sugar, and a pinch of salt, steamed into a firm, sweet cake.",
      },
    ],
    internalLinks: [
      { href: "/country/malawi", label: "Malawian recipes" },
      { href: "/recipe/futali-malawi", label: "Futali" },
      { href: "/recipe/chambo-malawi", label: "Chambo" },
      { href: "/recipe/mbatata-sweet-potato-cookies-malawi", label: "Mbatata cookies" },
    ],
  },
  "chakchouka-algeria": {
    dishSlug: "chakchouka-algeria",
    keyPhrases: ["chakchouka", "algeria chakcouta", "is chakchouka Algerian"],
    faqs: [
      {
        q: "Is chakchouka from Algeria?",
        a: "Chakchouka is a Maghrebi dish cooked across Algeria, Tunisia, and Libya. Algerian homes make it with peppers, tomatoes, onion, and eggs poached in the sauce.",
      },
      {
        q: "Is chakchouka the same as shakshuka?",
        a: "Yes, they are the same family of dish. Shakshuka is the spelling that spread internationally; chakchouka and chakcouta are North African spellings.",
      },
      {
        q: "Is chakchouka the same as chakhchoukha?",
        a: "No. Chakhchoukha is a different Algerian dish of torn flatbread soaked in a meat and vegetable stew.",
      },
    ],
    internalLinks: [
      { href: "/country/algeria", label: "Algerian recipes" },
      { href: "/recipe/ziri-zouna", label: "Ziri zouna" },
      { href: "/recipe/boulou", label: "Boulou" },
      { href: "/north-african-recipes", label: "North African recipes" },
    ],
  },
  sambusa: {
    dishSlug: "sambusa",
    keyPhrases: ["somali sambusa", "sambusa with ground beef or lamb", "Somali samosa"],
    faqs: [
      {
        q: "Should Somali sambusa use beef or lamb?",
        a: "Either works. Ground beef is the everyday choice; lamb is richer and common for festive batches. Lentil fillings make a vegetarian version.",
      },
      {
        q: "How is sambusa different from a samosa?",
        a: "They are related through Indian Ocean trade. Somali sambusa uses a thin wrapper folded into tight triangles and a cumin- and coriander-spiced filling, and it is a fixture of Ramadan iftar.",
      },
    ],
    internalLinks: [
      { href: "/country/somalia", label: "Somali recipes" },
      { href: "/recipe/somali-biryani-somalia", label: "Somali biryani" },
      { href: "/recipe/baasto-somalia", label: "Somali baasto" },
      { href: "/collections/ramadan-iftar", label: "Ramadan iftar recipes" },
    ],
  },
  "sayadeya-rice": {
    dishSlug: "sayadeya-rice",
    keyPhrases: ["sayadeya rice", "how to cook sayadeya rice", "Egyptian fisherman's rice"],
    faqs: [
      {
        q: "Why is sayadeya rice brown?",
        a: "The onions are cooked until deeply caramelised, and the rice simmers in that dark onion base, which gives it colour and a sweet, savoury depth.",
      },
      {
        q: "What fish is served with sayadeya rice?",
        a: "Fried or baked white fish, such as sea bream, sea bass, or mullet, the way it is served in Alexandria and other Egyptian coastal towns.",
      },
    ],
    internalLinks: [
      { href: "/country/egypt", label: "Egyptian recipes" },
      { href: "/recipe/alexandria-fish-fry", label: "Alexandria fish fry" },
      { href: "/recipe/samak-singari", label: "Samak singari" },
      { href: "/recipe/koshari", label: "Koshari" },
    ],
  },

  // --- Bing AI citations + GSC Generative AI Features winners (Dec 2026) ---
  "chakery-senegal": {
    dishSlug: "chakery-senegal",
    keyPhrases: [
      "chakery recipe",
      "degue senegal",
      "thiakry dessert",
      "Senegalese millet couscous dessert",
      "how to make chakery",
    ],
    faqs: [
      {
        q: "What is chakery (degue)?",
        a: "Chakery (also spelled thiakry or called degue) is a Senegalese dessert of steamed millet couscous folded into sweet cream, yogurt, condensed milk, vanilla, and raisins. It is served cold at celebrations in Dakar and across the Senegalese diaspora.",
      },
      {
        q: "Is chakery the same as degue?",
        a: "Yes—degue is a widely used name for the same millet-couscous-and-cream dessert. Chakery/thiakry refers to the steamed millet pearls; the finished sweet bowl is what many cooks call degue.",
      },
      {
        q: "How do you make chakery at home?",
        a: "Steam thiakry until soft, cool it, then fold into a sweet dairy base (cream, yogurt, condensed milk) with vanilla, sugar, raisins, and nutmeg. Chill for several hours so the grains absorb the cream.",
      },
      {
        q: "What can I use if I cannot find thiakry millet?",
        a: "Look for “thiakry,” “couscous de mil,” or millet couscous in African or French markets. In a pinch, fine millet couscous or small pearl couscous can stand in, though traditional millet flavor is best.",
      },
    ],
    internalLinks: [
      { href: "/recipe/chakery-senegal", label: "Chakery (degue)" },
      { href: "/country/senegal", label: "Senegalese recipes" },
      { href: "/senegalese-recipes", label: "Senegal recipe hub" },
      { href: "/recipe/thiebou-yapp-senegal", label: "Thiebou yapp" },
      { href: "/recipe/cafe-touba-senegal", label: "Café Touba" },
      { href: "/recipe/bissap-senegal", label: "Bissap" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "fufu-drc": {
    dishSlug: "fufu-drc",
    keyPhrases: ["fufu drc", "Congolese fufu", "how to make fufu", "cassava swallow DRC"],
    faqs: [
      {
        q: "What is fufu in the DRC?",
        a: "In the Democratic Republic of the Congo, fufu is a smooth cassava (and sometimes maize) swallow—a soft dough scooped by hand and eaten with soups and stews such as pondu or fish sauces.",
      },
      {
        q: "How do you make Congolese fufu?",
        a: "Cook cassava flour (or a cassava–maize mix) with water into a stiff dough, stirring vigorously until smooth and stretchy. Serve immediately with a saucy stew.",
      },
      {
        q: "What do you eat with DRC fufu?",
        a: "Classic partners include cassava-leaf stews (pondu/saka-saka), peanut sauces, grilled or stewed fish, and spicy tomato-based sauces.",
      },
      {
        q: "Is Congolese fufu the same as West African fufu?",
        a: "They share the swallow idea but differ by starch and method. West African fufu is often pounded yam, plantain, or cassava; Congolese home fufu is commonly a stirred cassava flour dough.",
      },
    ],
    internalLinks: [
      { href: "/recipe/fufu-drc", label: "Congolese fufu" },
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu guide" },
      { href: "/recipe/saka-saka-drc", label: "Saka-saka (pondu)" },
      { href: "/recipe/kwanga-drc", label: "Kwanga" },
      { href: "/country/democratic-republic-of-the-congo", label: "DRC recipes" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "mielie-bread-south-africa": {
    dishSlug: "mielie-bread-south-africa",
    keyPhrases: ["mielie bread", "South African mealie bread", "mieliebrood recipe"],
    faqs: [
      {
        q: "What is mielie bread?",
        a: "Mielie bread (mealie bread) is a moist South African loaf made with sweetcorn or maize, often baked for braais and family meals.",
      },
      {
        q: "Is mielie bread the same as cornbread?",
        a: "It is related to cornbread but usually sweeter and more cake-like from creamed corn or mealies, following South African braai-side tradition.",
      },
      {
        q: "What do you serve with mielie bread?",
        a: "Serve warm with butter, alongside braai meats, stews, or soups. It is a classic braai side in South Africa and Namibia.",
      },
    ],
    internalLinks: [
      { href: "/recipe/mielie-bread-south-africa", label: "Mielie bread" },
      { href: "/recipe/braai-south-africa", label: "Braai" },
      { href: "/recipe/dombolo-steamed-south-africa", label: "Dombolo" },
      { href: "/recipe/potbrood-namibia", label: "Potbrood" },
      { href: "/country/south-africa", label: "South African recipes" },
      { href: "/south-african-recipes", label: "South Africa hub" },
    ],
  },
  "to-burkina-faso": {
    dishSlug: "to-burkina-faso",
    keyPhrases: ["tô burkina", "to burkina faso", "sorghum tô", "how to make tô"],
    faqs: [
      {
        q: "What is tô (to) in Burkina Faso?",
        a: "Tô (often written to) is Burkina Faso’s staple swallow—a firm porridge made from millet, sorghum, or maize flour, eaten with vegetable or meat sauces.",
      },
      {
        q: "How do you eat tô?",
        a: "Pinch soft pieces with clean hands and dip into sauces such as sauce gombo, peanut sauce, or leafy stews. It is the daily starch across much of Burkina Faso.",
      },
      {
        q: "Is tô the same as fufu or ugali?",
        a: "All are swallows, but tô is typically West African millet/sorghum-based; ugali is East/Southern African maize; fufu varies by region and starch.",
      },
    ],
    internalLinks: [
      { href: "/recipe/to-burkina-faso", label: "Tô (Burkina Faso)" },
      { href: "/recipe/poulet-bicyclette-burkina-faso", label: "Poulet bicyclette" },
      { href: "/recipe/sauce-gombo-burkina-faso", label: "Sauce gombo" },
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/country/burkina-faso", label: "Burkina Faso recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
  },
  "braai-south-africa": {
    dishSlug: "braai-south-africa",
    keyPhrases: ["what is a braai", "South African braai", "braai recipe", "how to braai"],
    faqs: [
      {
        q: "What is a braai?",
        a: "A braai is South Africa’s charcoal or wood grill cookout—more than a barbecue. It is a social ritual with meat, sides like pap or mielie bread, and long fire-side conversation.",
      },
      {
        q: "What foods are typical at a braai?",
        a: "Boerewors, steaks, chicken, lamb chops, and sometimes fish, with sides such as pap, chakalaka, potato salad, and mielie bread.",
      },
      {
        q: "Is braai the same as barbecue?",
        a: "Related, but braai culture emphasizes wood/charcoal fire, specific cuts and sausages, and gathering as the main event—not just the cooking method.",
      },
    ],
    internalLinks: [
      { href: "/recipe/braai-south-africa", label: "Braai" },
      { href: "/recipe/mielie-bread-south-africa", label: "Mielie bread" },
      { href: "/recipe/bobotie", label: "Bobotie" },
      { href: "/recipe/potbrood-namibia", label: "Potbrood" },
      { href: "/country/south-africa", label: "South African recipes" },
      { href: "/south-african-recipes", label: "South Africa hub" },
    ],
  },
  "prego-no-pao-mozambique": {
    dishSlug: "prego-no-pao-mozambique",
    keyPhrases: ["prego no pão", "Mozambique steak roll", "prego sandwich"],
    faqs: [
      {
        q: "What is prego no pão?",
        a: "Prego no pão is a Mozambican (and Portuguese-influenced) garlicky steak sandwich—thin beef in a soft roll, often with spicy sauce.",
      },
      {
        q: "How do you make prego sauce?",
        a: "Crush garlic with oil, vinegar or wine, chili, and salt into a punchy marinade/sauce for the steak and the bread.",
      },
      {
        q: "What bread is used for prego?",
        a: "A soft Portuguese-style roll is traditional. Any soft white roll that can soak juices without falling apart works at home.",
      },
    ],
    internalLinks: [
      { href: "/recipe/prego-no-pao-mozambique", label: "Prego no pão" },
      { href: "/recipe/piri-piri-chicken-mozambique", label: "Piri-piri chicken" },
      { href: "/country/mozambique", label: "Mozambique recipes" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "hoenderpastei-south-africa": {
    dishSlug: "hoenderpastei-south-africa",
    keyPhrases: ["hoenderpastei", "South African chicken pie", "Afrikaans chicken pie"],
    faqs: [
      {
        q: "What is hoenderpastei?",
        a: "Hoenderpastei is a South African chicken pie—creamy chicken filling under pastry, a classic Afrikaans comfort bake for Sundays and potlucks.",
      },
      {
        q: "How is hoenderpastei different from British chicken pie?",
        a: "The idea is similar, but South African versions often use local seasoning, creamy white sauce, and family pastry traditions from Afrikaans kitchens.",
      },
      {
        q: "Can I freeze hoenderpastei?",
        a: "Yes—freeze baked or unbaked pie well wrapped. Reheat until the center is steaming hot.",
      },
    ],
    internalLinks: [
      { href: "/recipe/hoenderpastei-south-africa", label: "Hoenderpastei" },
      { href: "/recipe/bobotie", label: "Bobotie" },
      { href: "/recipe/dombolo-steamed-south-africa", label: "Dombolo" },
      { href: "/country/south-africa", label: "South African recipes" },
    ],
  },
  "bananes-au-four-gabon": {
    dishSlug: "bananes-au-four-gabon",
    keyPhrases: ["bananes au four", "Gabon baked bananas", "plantain dessert Gabon"],
    faqs: [
      {
        q: "What are bananes au four?",
        a: "Bananes au four are Gabonese oven-baked bananas or plantains, often sweetened and served as a simple dessert or side.",
      },
      {
        q: "Do I use sweet bananas or plantains?",
        a: "Recipes vary—ripe plantains hold up better in the oven; sweet bananas give a softer, dessert-like result. Follow the recipe’s produce note.",
      },
      {
        q: "What do you serve with bananes au four?",
        a: "Serve warm on their own, with cream, or beside savory Gabonese stews when using less-sweet plantains.",
      },
    ],
    internalLinks: [
      { href: "/recipe/bananes-au-four-gabon", label: "Bananes au four" },
      { href: "/recipe/feuilles-de-manioc-gabon-gabon", label: "Feuilles de manioc" },
      { href: "/country/gabon", label: "Gabonese recipes" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "ziri-zouna": {
    dishSlug: "ziri-zouna",
    keyPhrases: ["ziri zouna", "Algerian lamb stew", "Kabyle spring stew"],
    faqs: [
      {
        q: "What is ziri zouna?",
        a: "Ziri zouna is a Kabyle Algerian spring lamb stew with artichokes and fava beans—named in connection with Amazigh culinary heritage of the mountains.",
      },
      {
        q: "When is ziri zouna cooked?",
        a: "It is associated with spring, when fava beans and artichokes are young and tender.",
      },
      {
        q: "What do you serve with ziri zouna?",
        a: "Serve with bread to soak the broth, or light couscous depending on family tradition.",
      },
    ],
    internalLinks: [
      { href: "/recipe/ziri-zouna", label: "Ziri zouna" },
      { href: "/recipe/chakchouka-algeria", label: "Chakchouka" },
      { href: "/country/algeria", label: "Algerian recipes" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },

  injera: {
    dishSlug: "injera",
    keyPhrases: ["Ethiopian flatbread", "teff injera recipe", "how to make injera"],
    faqs: [
      {
        q: "What is injera?",
        a: "Injera is a soft, spongy Ethiopian and Eritrean flatbread made from fermented teff batter. It is both the plate and the utensil for stews like doro wat and lentil dishes.",
      },
      {
        q: "How long does injera batter need to ferment?",
        a: "Most home batters ferment 1–3 days at room temperature until bubbly and tangy. Cooler kitchens take longer; warmer ones ferment faster. A pleasant sour smell means it is ready.",
      },
      {
        q: "Can I make injera without teff flour?",
        a: "Traditional injera uses teff. A common home compromise mixes teff with wheat, sorghum, or self-rising flour when teff is scarce, but 100% teff gives the classic taste and texture.",
      },
      {
        q: "How do you cook injera at home?",
        a: "Pour a thin layer of fermented batter onto a hot nonstick or mitad-style pan, cover briefly so the top sets with eyes (holes), then slide it off—do not flip like a pancake.",
      },
    ],
    internalLinks: [
      { href: "/recipe/injera", label: "Injera" },
      { href: "/country/ethiopia", label: "Ethiopian recipes" },
      { href: "/blog/ethiopian-doro-wat-recipe", label: "Doro wat guide (pairs with injera)" },
      { href: "/recipe/gurasa-sudan", label: "Gurasa — Sudanese flatbread" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "feseekh-egypt": {
    dishSlug: "feseekh-egypt",
    keyPhrases: ["Egyptian feseekh", "fesikh", "fermented mullet", "Sham El-Nessim fish"],
    faqs: [
      {
        q: "What is feseekh (fesikh)?",
        a: "Feseekh (فسيخ) is Egyptian salted, fermented grey mullet traditionally eaten at Sham El-Nessim. It is intensely savory and must be prepared and stored carefully.",
      },
      {
        q: "Is homemade feseekh safe?",
        a: "Fermented fish can cause serious foodborne illness if mishandled. Prefer trusted producers or follow verified safety notes on the recipe. Never eat feseekh that smells rotten in a wrong way, looks slimy, or was stored warm.",
      },
      {
        q: "When do Egyptians eat feseekh?",
        a: "It is most associated with Sham El-Nessim, the spring festival. Families serve it with raw vegetables, lemon, and baladi bread.",
      },
      {
        q: "What is the difference between feseekh and other salted fish?",
        a: "Feseekh is specifically fermented whole mullet in the Egyptian tradition—not the same as Scandinavian lutefisk, Scandinavian gravlax, or generic salt fish.",
      },
    ],
    internalLinks: [
      { href: "/recipe/feseekh-egypt", label: "Feseekh culture & history" },
      { href: "/country/egypt", label: "Egyptian recipes" },
      { href: "/recipe/egyptian-tarb", label: "Egyptian tarb" },
      { href: "/recipe/classic-beef-hawawshi", label: "Hawawshi" },
      { href: "/recipe/baladi-bread", label: "Baladi bread" },
    ],
  },
  "egyptian-tarb": {
    dishSlug: "egyptian-tarb",
    keyPhrases: ["tarb", "tarb egyptian food", "Egyptian tarb recipe", "طرب"],
    faqs: [
      {
        q: "What is Egyptian tarb?",
        a: "Tarb (طرب) is Egyptian spiced minced meat wrapped or roasted in caul fat until crisp outside and juicy inside—a Cairo grill and home classic.",
      },
      {
        q: "What meat is used for tarb?",
        a: "Beef or lamb mince is common, seasoned with onion, spices, and herbs. Caul fat (omentum) holds the meat together as it cooks.",
      },
      {
        q: "How do you serve tarb?",
        a: "Serve hot with baladi bread, tahina, salads, and pickles. It works as a meze plate or a full meal with rice.",
      },
      {
        q: "Can I make tarb without caul fat?",
        a: "Caul fat is traditional for texture and moisture. Without it, shape tightly as kofta-style logs and roast carefully so they do not dry out.",
      },
    ],
    internalLinks: [
      { href: "/country/egypt", label: "Egyptian recipes" },
      { href: "/recipe/feseekh-egypt", label: "Feseekh" },
      { href: "/recipe/classic-beef-hawawshi", label: "Hawawshi" },
      { href: "/recipe/baladi-bread", label: "Baladi bread" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "isijingi-south-africa": {
    dishSlug: "isijingi-south-africa",
    keyPhrases: ["isijingi", "Zulu pumpkin porridge", "South African pumpkin maize"],
    faqs: [
      {
        q: "What is isijingi?",
        a: "Isijingi is a Zulu comfort porridge of pumpkin or butternut cooked with maize meal—soft, mildly sweet, and often finished with a little sugar or butter.",
      },
      {
        q: "Is isijingi a breakfast or side dish?",
        a: "Both. Families serve it as a warm breakfast porridge or alongside savory meals depending on how sweet it is finished.",
      },
      {
        q: "What pumpkin works best for isijingi?",
        a: "Butternut or a dry cooking pumpkin that mashes smoothly. Avoid watery squash or the porridge becomes thin.",
      },
    ],
    internalLinks: [
      { href: "/country/south-africa", label: "South African recipes" },
      { href: "/recipe/dombolo-steamed-south-africa", label: "Dombolo" },
      { href: "/recipe/potbrood-namibia", label: "Potbrood" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  pilau: {
    dishSlug: "pilau",
    keyPhrases: ["pilau", "Tanzanian pilau", "East African pilau recipe"],
    faqs: [
      {
        q: "What is pilau?",
        a: "Pilau is fragrant spiced rice cooked with meat and pilau masala along the Swahili coast of East Africa—especially Tanzania and Kenya.",
      },
      {
        q: "How is pilau different from biryani?",
        a: "Pilau usually cooks rice and spices together in one pot. Biryani often layers partially cooked rice over a separate gravy and finishes by steaming.",
      },
      {
        q: "What spices go in pilau masala?",
        a: "Typical blends include cumin, cardamom, cinnamon, cloves, and black pepper. Fresh stock and browned onions build the base flavor.",
      },
    ],
    internalLinks: [
      { href: "/country/tanzania", label: "Tanzanian recipes" },
      { href: "/recipe/pilau-kenya", label: "Kenyan pilau" },
      { href: "/recipe/pilau", label: "Tanzanian beef pilau" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "alicha-eritrea": {
    dishSlug: "alicha-eritrea",
    keyPhrases: ["alicha", "Eritrean alicha", "mild Ethiopian stew"],
    faqs: [
      {
        q: "What is alicha?",
        a: "Alicha is a mild turmeric-colored stew from Eritrea and Ethiopia—gentler than berbere-heavy wot, made with meat or vegetables and aromatics.",
      },
      {
        q: "Is alicha spicy?",
        a: "It is usually mild and aromatic rather than hot. Heat comes from optional chili on the side, not from a heavy berbere base.",
      },
      {
        q: "What do you eat with alicha?",
        a: "Injera is the classic pairing. Rice or flatbread also works when injera is unavailable.",
      },
    ],
    internalLinks: [
      { href: "/country/eritrea", label: "Eritrean recipes" },
      { href: "/recipe/injera", label: "Injera" },
      { href: "/recipe/doro-wat-ethiopia", label: "Doro wat" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipe hub" },
    ],
  },
  "jollof-rice-liberian": {
    dishSlug: "jollof-rice-liberian",
    keyPhrases: ["liberian jollof rice recipe", "Liberian jollof", "West African jollof"],
    faqs: [
      {
        q: "How is Liberian jollof different from Nigerian jollof?",
        a: "Liberian jollof is often tomato-forward and cooked as a hearty one-pot rice with a distinct local seasoning profile—less smoky-party-jollof than many Nigerian versions.",
      },
      {
        q: "Can I make Liberian jollof with long-grain rice?",
        a: "Yes. Rinse well, bloom the tomato base thoroughly, then steam gently so grains stay separate but coated in sauce.",
      },
      {
        q: "What protein goes with Liberian jollof?",
        a: "Chicken, fish, or stewed meat are common. Serve with fried plantain or a simple salad.",
      },
    ],
    internalLinks: [
      { href: "/country/liberia", label: "Liberian recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/blog/authentic-jollof-rice-recipe", label: "Jollof rice guide" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
    ],
  },
  "gurasa-sudan": {
    dishSlug: "gurasa-sudan",
    keyPhrases: ["Sudanese bread", "gurasa recipe", "Sudanese flatbread"],
    faqs: [
      {
        q: "What is gurasa?",
        a: "Gurasa is a soft Sudanese flatbread or pancake-like bread, often made from wheat flour. It is eaten with stews, mullah, or savory sauces across Sudan.",
      },
      {
        q: "How is gurasa different from injera?",
        a: "Injera is usually teff-based and strongly fermented with a spongy sour crumb. Gurasa is typically wheat-based, milder, and closer to a soft pancake or flatbread.",
      },
      {
        q: "What do you serve with gurasa?",
        a: "Common pairings include mullah stews, lentils, meat sauces, and breakfast spreads. Tear pieces of gurasa to scoop the stew.",
      },
      {
        q: "Can I make gurasa without special equipment?",
        a: "Yes. A good nonstick skillet or crepe pan works at home. Cook until set and lightly spotted; keep finished breads covered so they stay soft.",
      },
    ],
    internalLinks: [
      { href: "/recipe/gurasa-sudan", label: "Gurasa" },
      { href: "/country/sudan", label: "Sudanese recipes" },
      { href: "/recipe/aseeda-sudan", label: "Sudanese aseeda" },
      { href: "/recipe/karkade-sudani-sudan", label: "Sudanese karkade" },
      { href: "/recipe/injera", label: "Ethiopian injera" },
    ],
  },
  "burukutu-nigeria": {
    dishSlug: "burukutu-nigeria",
    keyPhrases: ["burukutu drink", "brukutu", "Nigerian fermented drink"],
    faqs: [
      {
        q: "What is burukutu?",
        a: "Burukutu (also called brukutu) is a traditional West African fermented drink, popular in parts of Nigeria and neighboring regions, typically made from sorghum or millet.",
      },
      {
        q: "Is burukutu alcoholic?",
        a: "Yes—burukutu is a lightly to moderately alcoholic fermented beverage, depending on fermentation time and local practice. Treat it as a traditional drink, not a soft drink.",
      },
      {
        q: "How is burukutu made?",
        a: "Grains are soaked, milled or mashed, cooked into a mash, then fermented. Time and local starter cultures shape flavor—from tangy to robust.",
      },
      {
        q: "What does burukutu taste like?",
        a: "Expect a sour, grainy, slightly yeasty profile similar to other African sorghum beers. Fresh burukutu is preferred; flavor changes as fermentation continues.",
      },
    ],
    internalLinks: [
      { href: "/recipe/burukutu-nigeria", label: "Burukutu" },
      { href: "/country/nigeria", label: "Nigerian recipes" },
      { href: "/recipe/ogi-nigeria", label: "Ogi (pap)" },
      { href: "/recipe/pepe-soup-nigeria", label: "Pepe soup" },
      { href: "/recipe/jollof-rice-liberian", label: "Liberian jollof rice" },
    ],
  },
  "banku-and-tilapia-ghana": {
    dishSlug: "banku-and-tilapia-ghana",
    keyPhrases: ["banku and tilapia", "Ghanaian banku", "grilled tilapia Ghana"],
    faqs: [
      {
        q: "What is banku and tilapia?",
        a: "Banku is a fermented corn and cassava dough dumpling from Ghana, classically served with grilled tilapia and a spicy pepper sauce or okro stew.",
      },
      {
        q: "How do you eat banku with tilapia?",
        a: "Pinch soft banku with your fingers, scoop pepper sauce, and eat alongside the fish. It is a hands-on meal—serve lemon or lime and fresh peppers on the side.",
      },
      {
        q: "Can I make banku without cassava dough?",
        a: "Traditional banku uses both corn and cassava. Some home cooks adjust ratios when cassava dough is hard to find, but cassava helps the stretchy texture.",
      },
    ],
    internalLinks: [
      { href: "/recipe/banku-and-tilapia-ghana", label: "Banku & tilapia guide" },
      { href: "/country/ghana", label: "Ghanaian recipes" },
      { href: "/recipe/pepe-soup-nigeria", label: "Pepe soup" },
      { href: "/recipe/jollof-rice-liberian", label: "Liberian jollof" },
      { href: "/cuisine-map", label: "Cuisine map" },
    ],
  },
  "dombolo-steamed-south-africa": {
    dishSlug: "dombolo-steamed-south-africa",
    keyPhrases: ["how to make dombolo", "South African dumplings", "steamed dombolo"],
    faqs: [
      {
        q: "What is dombolo?",
        a: "Dombolo are soft South African steamed dumplings (also called phuthu or dumpling bread in some homes), often cooked over stew so they soak up the gravy.",
      },
      {
        q: "How long do you steam dombolo?",
        a: "Most batches steam 30–45 minutes until cooked through and fluffy. Keep the lid on—lifting too often drops the temperature and can leave them dense.",
      },
      {
        q: "What do you serve with dombolo?",
        a: "Serve with rich stews, oxtail, beef curry, or bean dishes. Dombolo is meant to mop up sauce.",
      },
    ],
    internalLinks: [
      { href: "/recipe/dombolo-steamed-south-africa", label: "Dombolo" },
      { href: "/country/south-africa", label: "South African recipes" },
      { href: "/recipe/skopo-south-africa", label: "Skopo" },
      { href: "/recipe/potbrood-namibia", label: "Potbrood" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "feuilles-de-manioc-gabon-gabon": {
    dishSlug: "feuilles-de-manioc-gabon-gabon",
    keyPhrases: ["feuille de manioc", "cassava leaves Gabon", "sauce feuille"],
    faqs: [
      {
        q: "What is feuilles de manioc?",
        a: "Feuilles de manioc are cassava leaves cooked as a savory green stew or sauce—central to Gabonese and wider Central African cooking, often with fish, meat, or peanut.",
      },
      {
        q: "Are cassava leaves safe to eat?",
        a: "Cassava leaves must be thoroughly cooked; raw leaves contain compounds that need proper preparation. Follow the recipe’s cooking time and never serve undercooked leaves.",
      },
      {
        q: "What does feuille de manioc taste like?",
        a: "Deeply savory and earthy, similar to other cassava-leaf dishes like Congolese pondu or Zambian katapa, with regional seasoning differences.",
      },
    ],
    internalLinks: [
      { href: "/recipe/feuilles-de-manioc-gabon-gabon", label: "Feuilles de manioc guide" },
      { href: "/country/gabon", label: "Gabonese recipes" },
      { href: "/recipe/katapa-zambia", label: "Zambian katapa" },
      { href: "/recipe/chiponde-malawi", label: "Chiponde (Malawi)" },
      { href: "/recipe/sauce-feuille-guinee-guinea", label: "Sauce feuille (Guinea)" },
      { href: "/recipe/lumanda-zambia", label: "Lumanda greens" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },

  // --- Week 3–4 winner clusters ---
  "katapa-zambia": {
    dishSlug: "katapa-zambia",
    keyPhrases: ["katapa recipe", "Zambian cassava leaves", "how to cook katapa"],
    faqs: [
      {
        q: "What is katapa?",
        a: "Katapa is a Zambian dish of pounded cassava leaves, often cooked with groundnuts (peanuts). It is a staple green stew served with nshima.",
      },
      {
        q: "How long does katapa take to cook?",
        a: "Cassava leaves need thorough cooking—often 45–90 minutes depending on whether leaves are fresh, frozen, or pre-pounded—until soft and safe to eat.",
      },
      {
        q: "What do you serve with katapa?",
        a: "Classic pairing is nshima (maize porridge). Some homes add dried fish, meat, or tomatoes for depth.",
      },
      {
        q: "How is katapa different from Congolese pondu or Gabonese feuilles de manioc?",
        a: "All are cassava-leaf dishes. Katapa is the Zambian groundnut-forward style; pondu and feuilles de manioc use related leaves with different seasonings and fats by region.",
      },
    ],
    internalLinks: [
      { href: "/recipe/katapa-zambia", label: "Katapa" },
      { href: "/country/zambia", label: "Zambian recipes" },
      { href: "/recipe/lumanda-zambia", label: "Lumanda greens" },
      { href: "/recipe/chiponde-malawi", label: "Chiponde (Malawi)" },
      { href: "/recipe/feuilles-de-manioc-gabon-gabon", label: "Feuilles de manioc" },
      { href: "/atlas", label: "Cassava-leaf cluster on the atlas" },
    ],
  },
  "bonbon-coco-madagascar": {
    dishSlug: "bonbon-coco-madagascar",
    keyPhrases: ["bonbon coco madagascar recipe", "Malagasy coconut sweets", "bonbon coco"],
    faqs: [
      {
        q: "What is bonbon coco?",
        a: "Bonbon coco are Malagasy coconut sweets—chewy or caramelized coconut confections popular as snacks and treats across Madagascar.",
      },
      {
        q: "What ingredients do I need for bonbon coco?",
        a: "Typically grated coconut, sugar, and often vanilla or citrus. Some versions use condensed milk or caramelize the sugar for a deeper flavor.",
      },
      {
        q: "How do you store bonbon coco?",
        a: "Keep in an airtight container at room temperature for several days. In humid climates, refrigerate lightly and bring to room temperature before serving.",
      },
      {
        q: "What other Malagasy snacks pair with bonbon coco?",
        a: "Try mofo anana (greens fritters) for a savory contrast, or other Malagasy sweets like koba akondro for a full island snack spread.",
      },
    ],
    internalLinks: [
      { href: "/recipe/bonbon-coco-madagascar", label: "Bonbon coco" },
      { href: "/country/madagascar", label: "Madagascar recipes" },
      { href: "/recipe/mofo-anana-madagascar", label: "Mofo anana" },
      { href: "/recipe/koba-akondro-madagascar", label: "Koba akondro" },
      { href: "/atlas", label: "Malagasy cluster on the atlas" },
      { href: "/meals", label: "Snacks & meals" },
    ],
  },
  "mahamri-kenya": {
    dishSlug: "mahamri-kenya",
    keyPhrases: ["how to make mahamri", "mahamri recipe", "Kenyan mandazi"],
    faqs: [
      {
        q: "What is mahamri?",
        a: "Mahamri (also related to mandazi) are lightly sweet, cardamom-scented fried breads from the Kenyan and Swahili coast—often eaten with tea or coffee.",
      },
      {
        q: "Is mahamri the same as mandazi?",
        a: "They are closely related East African fried doughs. Mahamri are often richer and more aromatic (cardamom, coconut milk in some kitchens); mandazi are the broader cousin across the region.",
      },
      {
        q: "How do you make mahamri soft inside?",
        a: "Don’t over-flour the dough, let it rest so gluten relaxes, and fry in steady medium heat so the outside browns while the inside cooks through.",
      },
      {
        q: "What should I serve with mahamri?",
        a: "Tea or spiced chai is classic. For a coastal meal, pair with urojo (Zanzibar mix) or a light breakfast spread.",
      },
    ],
    internalLinks: [
      { href: "/recipe/mahamri-kenya", label: "Mahamri" },
      { href: "/country/kenya", label: "Kenyan recipes" },
      { href: "/recipe/urojo-tanzania", label: "Urojo (Zanzibar mix)" },
      { href: "/recipe/ugali-na-samaki", label: "Ugali na samaki" },
      { href: "/cuisine-map", label: "Cuisine map" },
      { href: "/atlas", label: "East African cluster on the atlas" },
    ],
  },
  "lumanda-zambia": {
    dishSlug: "lumanda-zambia",
    keyPhrases: ["lumanda", "lumanda in english", "Zambian greens"],
    faqs: [
      {
        q: "What is lumanda?",
        a: "Lumanda is a Zambian leafy green (often a wild or garden green depending on region). It is cooked as a savory relish alongside nshima.",
      },
      {
        q: "How do you cook lumanda?",
        a: "Wash thoroughly, chop, and simmer with onion, tomato, and oil or groundnuts until tender. Season simply so the green flavor stays forward.",
      },
      {
        q: "What is lumanda in English?",
        a: "English names vary by the exact plant used locally—many cooks describe it as a Zambian wild or traditional green similar to other African leaf relishes.",
      },
    ],
    internalLinks: [
      { href: "/recipe/lumanda-zambia", label: "Lumanda" },
      { href: "/recipe/katapa-zambia", label: "Katapa (cassava leaves)" },
      { href: "/recipe/chiponde-malawi", label: "Chiponde" },
      { href: "/country/zambia", label: "Zambian recipes" },
      { href: "/atlas", label: "Greens cluster on the atlas" },
    ],
  },
  "mofo-anana-madagascar": {
    dishSlug: "mofo-anana-madagascar",
    keyPhrases: ["mofo anana", "Malagasy fritters", "greens fritters Madagascar"],
    faqs: [
      {
        q: "What is mofo anana?",
        a: "Mofo anana are Malagasy fritters made with batter and leafy greens—crispy outside, soft inside, sold as street snacks and home treats.",
      },
      {
        q: "Which greens work for mofo anana?",
        a: "Traditional local greens are ideal; spinach or similar mild greens work at home when Malagasy greens are unavailable.",
      },
      {
        q: "Are mofo anana sweet or savory?",
        a: "Savory. They pair well with a hot sauce or as a snack beside sweets like bonbon coco for a Malagasy tasting spread.",
      },
    ],
    internalLinks: [
      { href: "/recipe/mofo-anana-madagascar", label: "Mofo anana" },
      { href: "/recipe/bonbon-coco-madagascar", label: "Bonbon coco" },
      { href: "/recipe/koba-akondro-madagascar", label: "Koba akondro" },
      { href: "/country/madagascar", label: "Madagascar recipes" },
      { href: "/atlas", label: "Malagasy cluster on the atlas" },
    ],
  },
  "urojo-tanzania": {
    dishSlug: "urojo-tanzania",
    keyPhrases: ["urojo soup", "Zanzibar mix", "urojo recipe"],
    faqs: [
      {
        q: "What is urojo?",
        a: "Urojo (Zanzibar mix) is a tangy Tanzanian street soup—usually a spiced potato-based broth topped with bhajias, boiled eggs, chutneys, and crunchy garnishes.",
      },
      {
        q: "Is urojo the same as Zanzibar mix?",
        a: "Yes—Zanzibar mix is the common English name for urojo, especially in coastal Tanzania and diaspora shops.",
      },
      {
        q: "What do you eat with urojo?",
        a: "It is a full bowl on its own. For a Swahili snack spread, add mahamri or mandazi on the side with tea.",
      },
    ],
    internalLinks: [
      { href: "/recipe/urojo-tanzania", label: "Urojo" },
      { href: "/recipe/mahamri-kenya", label: "Mahamri" },
      { href: "/country/tanzania", label: "Tanzanian recipes" },
      { href: "/cuisine-map", label: "Cuisine map" },
      { href: "/atlas", label: "East African cluster on the atlas" },
    ],
  },
  "chiponde-malawi": {
    dishSlug: "chiponde-malawi",
    keyPhrases: ["chiponde malawi", "Malawian dish chiponde"],
    faqs: [
      {
        q: "What is chiponde?",
        a: "Chiponde is a Malawian dish featured on LadhaQuest’s Southern African greens and relish cluster—cook it as a savory accompaniment in the Malawian style.",
      },
      {
        q: "What goes well with chiponde?",
        a: "Serve with nsima (Malawi’s maize staple) and explore related greens like Zambian katapa and lumanda for a regional tasting set.",
      },
      {
        q: "Where else should I explore after chiponde?",
        a: "Browse Malawi and Zambia country pages, or open the African Food Atlas cassava-leaf and greens cluster for related recipes.",
      },
    ],
    internalLinks: [
      { href: "/recipe/chiponde-malawi", label: "Chiponde" },
      { href: "/recipe/katapa-zambia", label: "Katapa" },
      { href: "/recipe/lumanda-zambia", label: "Lumanda" },
      { href: "/country/malawi", label: "Malawian recipes" },
      { href: "/atlas", label: "Greens cluster on the atlas" },
    ],
  },

  // --- Liberian / Cape Verde / São Tomé long-tails ---
  "jollof-rice-liberian": {
    dishSlug: "jollof-rice-liberian",
    keyPhrases: [
      "liberian jollof rice recipe",
      "how to cook liberian jollof rice",
      "jollof rice liberian recipe",
    ],
    faqs: [
      {
        q: "How is Liberian jollof different from Nigerian or Ghanaian jollof?",
        a: "Liberian jollof is typically a tomato-rich, one-pot rice with its own spice balance and texture. Nigerian and Ghanaian styles use different pepper blends, rice handling, and party-rice techniques—Liberian jollof stands on its own.",
      },
      {
        q: "What rice works best for Liberian jollof?",
        a: "Long-grain rice is common. Rinse until water runs clearer, then cook in the tomato-pepper base so grains absorb flavor without turning mushy.",
      },
      {
        q: "What do you serve with Liberian jollof?",
        a: "Fried plantain, salad, or grilled chicken/fish are classic sides. Keep the pepper heat adjustable for the table.",
      },
      {
        q: "Can I make Liberian jollof without specialty peppers?",
        a: "Yes—use available fresh chili or cayenne with tomato paste and onions. The key is a deep tomato base and well-seasoned stock.",
      },
    ],
    internalLinks: [
      { href: "/recipe/jollof-rice-liberian", label: "Liberian jollof" },
      { href: "/country/liberia", label: "Liberian recipes" },
      { href: "/recipe/banku-and-tilapia-ghana", label: "Banku and tilapia" },
      { href: "/recipe/burukutu-nigeria", label: "Burukutu" },
      { href: "/atlas", label: "African food atlas" },
    ],
  },
  "fruta-pão-assada-sao-tome-and-principe": {
    dishSlug: "fruta-pão-assada-sao-tome-and-principe",
    keyPhrases: ["fruta pão", "fruta pão de são tomé", "roasted breadfruit"],
    faqs: [
      {
        q: "What is fruta pão assada?",
        a: "Fruta pão assada is roasted breadfruit prepared in the São Tomé and Príncipe style—a starchy island staple with a mild, potato-like crumb when cooked.",
      },
      {
        q: "How do you roast breadfruit?",
        a: "Score or portion the fruit, oil lightly, and roast until the flesh is soft and the edges caramelize. Season simply so the breadfruit flavor stays clear.",
      },
      {
        q: "What else should I cook from São Tomé?",
        a: "Try Santomean frango à cabidela and other island recipes, or browse the São Tomé country hub for more Lusophone African dishes.",
      },
    ],
    internalLinks: [
      { href: "/recipe/calulu-sao-tome", label: "Calulu" },
      { href: "/country/sao-tome-and-principe", label: "São Tomé recipes" },
      {
        href: "/recipe/frango-a-cabidela-santomense-sao-tome-and-principe",
        label: "Frango à cabidela",
      },
      { href: "/recipe/cachupa", label: "Cape Verdean cachupa" },
      { href: "/atlas", label: "Island cooking on the atlas" },
    ],
  },
  "djagacida-cape-verde": {
    dishSlug: "djagacida-cape-verde",
    keyPhrases: ["djagacida", "Cape Verde rice", "Cabo Verde djagacida"],
    faqs: [
      {
        q: "What is djagacida?",
        a: "Djagacida is a Cape Verdean (Cabo Verde) rice dish—savory, comforting, and often cooked with beans and seasoned stock as an everyday island meal.",
      },
      {
        q: "How is djagacida different from cachupa?",
        a: "Cachupa is the slow corn-and-bean national stew. Djagacida is a rice-centered plate—lighter and faster, while still tasting distinctly Cape Verdean.",
      },
      {
        q: "What should I serve with djagacida?",
        a: "A simple salad, fried fish, or leftover cachupa on the side makes a full Cabo Verdean table.",
      },
    ],
    internalLinks: [
      { href: "/recipe/djagacida-cape-verde", label: "Djagacida" },
      { href: "/country/cape-verde", label: "Cape Verde recipes" },
      { href: "/recipe/cachupa", label: "Cachupa" },
      {
        href: "/recipe/calulu-sao-tome",
        label: "Calulu (São Tomé)",
      },
      { href: "/atlas", label: "Island cluster on the atlas" },
    ],
  },
  cachupa: {
    dishSlug: "cachupa",
    keyPhrases: ["cachupa", "Cape Verde stew", "Cabo Verde cachupa"],
    faqs: [
      {
        q: "What is cachupa?",
        a: "Cachupa is Cape Verde’s national stew of slow-cooked corn (hominy), beans, and often meat, sausage, or fish. It is hearty, layered, and cooked low and slow.",
      },
      {
        q: "What is the difference between cachupa rica and cachupa pobre?",
        a: "Cachupa rica is the richer weekend version with more meats; cachupa pobre is the everyday, lighter bean-and-corn pot. Both are authentic Cabo Verdean cooking.",
      },
      {
        q: "How long does cachupa take?",
        a: "Plan for a long simmer—often 2+ hours—so the corn softens and flavors meld. Many cooks prepare a large pot for leftovers that taste better the next day.",
      },
      {
        q: "What else pairs with cachupa?",
        a: "Try djagacida for a rice day, or explore other Lusophone African dishes from São Tomé on LadhaQuest.",
      },
    ],
    internalLinks: [
      { href: "/recipe/cachupa", label: "Cachupa" },
      { href: "/country/cape-verde", label: "Cape Verde recipes" },
      { href: "/recipe/djagacida-cape-verde", label: "Djagacida" },
      {
        href: "/recipe/frango-a-cabidela-santomense-sao-tome-and-principe",
        label: "Frango à cabidela",
      },
      { href: "/atlas", label: "Island cluster on the atlas" },
    ],
  },
  "frango-à-cabidela-santomense-sao-tome-and-principe": {
    dishSlug: "frango-à-cabidela-santomense-sao-tome-and-principe",
    keyPhrases: ["cabidela", "frango à cabidela", "São Tomé chicken"],
    faqs: [
      {
        q: "What is frango à cabidela?",
        a: "Frango à cabidela is a Portuguese-influenced chicken dish cooked with a thickened sauce traditionally including chicken blood—prepared in a Santomean style on São Tomé and Príncipe.",
      },
      {
        q: "Is cabidela the same in Angola and São Tomé?",
        a: "Related techniques travel across Lusophone Africa, but seasoning and sides differ by country. This recipe follows the Santomean presentation on LadhaQuest.",
      },
      {
        q: "What can I serve with cabidela?",
        a: "Rice or roasted breadfruit (fruta pão) make natural companions on a São Tomé table.",
      },
    ],
    internalLinks: [
      {
        href: "/recipe/frango-a-cabidela-santomense-sao-tome-and-principe",
        label: "Cabidela",
      },
      { href: "/country/sao-tome-and-principe", label: "São Tomé recipes" },
      {
        href: "/recipe/calulu-sao-tome",
        label: "Calulu",
      },
      { href: "/recipe/cachupa", label: "Cape Verdean cachupa" },
      { href: "/atlas", label: "Island cluster on the atlas" },
    ],
  },
  "bourgeois-grillé-seychelles": {
    dishSlug: "bourgeois-grillé-seychelles",
    keyPhrases: ["bourgeois fish seychelles", "bourgeois grillé", "Seychelles red snapper"],
    faqs: [
      {
        q: "What is bourgeois grillé?",
        a: "Bourgeois grillé is grilled bourgeois fish (a prized red snapper) from the Seychelles—simply seasoned Creole-style and cooked over high heat.",
      },
      {
        q: "What fish can I use if I can’t find bourgeois?",
        a: "Any firm red snapper or similar reef fish works. Keep the seasoning bright and don’t overcook the fillets.",
      },
      {
        q: "What sides go with Seychellois grilled fish?",
        a: "Rice, grilled vegetables, or a fresh salad. Explore other Indian Ocean recipes on the atlas for a wider island spread.",
      },
    ],
    internalLinks: [
      { href: "/recipe/bourgeois-grille-seychelles", label: "Bourgeois grillé" },
      { href: "/country/seychelles", label: "Seychelles recipes" },
      {
        href: "/recipe/calulu-sao-tome",
        label: "Calulu (São Tomé)",
      },
      { href: "/recipe/bonbon-coco-madagascar", label: "Bonbon coco" },
      { href: "/atlas", label: "Island cluster on the atlas" },
    ],
  },
};

/**
 * Dish encyclopedia URLs 301 to /recipe/* when a cookable recipe exists.
 * Never emit /dish/ internal links from recipe pages — they feed GSC
 * "Page with redirect" and burn crawl budget on intentional aliases.
 * @param {InternalLink[]} links
 * @param {string} recipeSlug
 */
function canonicalizeInternalLinks(links, recipeSlug) {
  const selfPaths = new Set([
    `/recipe/${recipeSlug}`,
    `/dish/${recipeSlug}`,
  ]);
  const out = [];
  const seen = new Set();
  for (const link of links || []) {
    if (!link?.href) continue;
    let href = canonicalizeInternalHref(String(link.href));
    if (selfPaths.has(href) || seen.has(href)) continue;
    seen.add(href);
    const label = String(link.label || "")
      .replace(/\s+encyclopedia entry$/i, "")
      .replace(/\s+encyclopedia$/i, "")
      .replace(/\s+culture & history$/i, " — culture & history")
      .trim();
    out.push({ href, label: label || href });
  }
  return out;
}

/**
 * @param {string|null|undefined} slug
 * @returns {RecipeEnrichment | null}
 */
export function getRecipeSeoEnrichment(slug) {
  if (!slug) return null;
  const key = String(slug);
  /** @type {RecipeEnrichment | undefined} */
  let raw =
    RECIPE_SEO_ENRICHMENT[key] ||
    RECIPE_SEO_ENRICHMENT[recipeStorageSlug(key)] ||
    RECIPE_SEO_ENRICHMENT[canonicalRecipeSlug(key)];
  if (!raw) return null;
  const recipeSlug = canonicalRecipeSlug(key) || key;
  return {
    ...raw,
    internalLinks: canonicalizeInternalLinks(raw.internalLinks, recipeSlug),
  };
}

/**
 * Prefer an explicit recipe slug when the dish page knows one; otherwise
 * fall back to the dish slug (shared-slug convention on LadhaQuest).
 * @param {{ recipeSlug?: string|null, dishSlug?: string|null }} input
 */
export function dishToRecipePath(input) {
  const recipeSlug = String(input?.recipeSlug || "").trim();
  const dishSlug = String(input?.dishSlug || "").trim();
  const slug = canonicalRecipeSlug(recipeSlug || dishSlug);
  return slug ? `/recipe/${slug}` : null;
}
