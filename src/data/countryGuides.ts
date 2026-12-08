export interface CountryGuide {
  /** One-paragraph editorial introduction to the cuisine. */
  intro: string;
  /** How meals are typically structured through the day. */
  mealStructure: string[];
  /** Notes on festive / ceremonial eating. */
  festive: string;
  /** Signature flavour notes used in the guide header. */
  flavours: string[];
  /** Curated first recipes for hub visitors (T-C1). */
  startHere?: { name: string; slug: string }[];
  /** Diaspora shopping notes for cooking abroad. */
  shopAbroad?: string;
}

/**
 * Editorial country-guide copy. Countries that are not listed fall back to
 * `buildGenericGuide()` so every hub still renders a full guide.
 */
export const COUNTRY_GUIDES: Record<string, CountryGuide> = {
  Nigeria: {
    intro:
      "Nigerian cooking is built on bold, layered heat: blended scotch bonnet and red bell pepper bases, palm oil, locust bean and smoked fish or crayfish for depth. Regional styles differ sharply — Yoruba kitchens in the south-west lean on stews and steamed bean puddings, Igbo cooking in the south-east on yam, cocoyam thickeners and bitter greens, and northern Hausa food on grains, groundnut and grilled meat. If you are searching for Nigerian food abroad, start with jollof rice or pepper soup, then learn one swallow-and-soup pairing such as egusi with eba.",
    mealStructure: [
      "Breakfast: akara or moi moi with pap (ogi), or bread and tea",
      "Lunch: a swallow (pounded yam, eba, amala) with soup, or jollof and protein",
      "Dinner: rice or yam dishes, lighter soups, roasted plantain",
      "Street food: suya, puff-puff, boli, chin chin",
    ],
    festive:
      "Weddings, naming ceremonies and Christmas call for party jollof cooked over firewood, fried rice, moi moi, small chops and pepper soup. In the north, Eid brings tuwo and miyan taushe; ram is slaughtered and shared with neighbours.",
    flavours: ["scotch bonnet", "palm oil", "locust bean (iru)", "crayfish", "smoked fish"],
    startHere: [
      { name: "Jollof rice", slug: "jollof-rice-nigeria" },
      { name: "Egusi soup", slug: "egusi-soup-nigeria" },
      { name: "Suya", slug: "suya-nigeria" },
      { name: "Pepper soup", slug: "pepper-soup-nigeria" },
    ],
    shopAbroad:
      "Look for scotch bonnet (or habanero), palm oil, crayfish powder, iru/dawadawa, and egusi (or hulled pumpkin seeds) in African grocery stores. Diaspora cooks can blend red bell pepper with chili when fresh peppers are scarce.",
  },
  Ethiopia: {
    intro:
      "Ethiopian food centres on injera, a sour teff flatbread that doubles as plate and utensil, topped with wot (stews) seasoned with berbere and nitir kibbeh, the spiced clarified butter. Fasting days in the Orthodox calendar produced one of the world's richest vegan repertoires — lentils, split peas, cabbage, collards and beetroot served side by side. New cooks usually start with injera and one mild stew, then add doro wat when ready for berbere heat.",
    mealStructure: [
      "Breakfast: firfir or chechebsa with tea",
      "Lunch and dinner: a shared injera platter with several wot",
      "Fasting days (Wednesday, Friday, Lent): fully plant-based beyaynetu",
      "Coffee: a three-round jebena ceremony after meals",
    ],
    festive:
      "Meskel, Timkat and Easter (Fasika) are marked with doro wot simmered for hours with hard-boiled eggs, kitfo for honoured guests, and tej, the honey wine, poured from berele flasks.",
    flavours: ["berbere", "nitir kibbeh", "teff", "korerima", "mitmita"],
    startHere: [
      { name: "Injera", slug: "injera" },
      { name: "Doro wat", slug: "doro-wat-ethiopia" },
      { name: "Shiro wot", slug: "shiro-wot-ethiopia" },
    ],
    shopAbroad:
      "Look for teff flour (or a teff blend), berbere, niter kibbeh or clarified butter, and dried chickpea flour for shiro. Mitmita and korerima are worth seeking for authentic heat.",
  },
  Morocco: {
    intro:
      "Moroccan cuisine sits where Amazigh, Andalusian, Arab and Saharan cooking meet: slow tagines balancing salt and sweet, couscous steamed three times, and preserved lemon, saffron and ras el hanout carrying the aroma. Bread (khobz) is the utensil at almost every table. Start with a weeknight tagine or harira, then graduate to Friday couscous.",
    mealStructure: [
      "Breakfast: msemen, baghrir or harcha with amlou, honey and mint tea",
      "Lunch: the main meal — tagine or couscous, always with bread",
      "Friday: couscous with seven vegetables after prayers",
      "Evening: harira soup, salads, grilled skewers",
    ],
    festive:
      "Ramadan evenings open with harira, chebakia and dates. Eid al-Adha brings mechoui and offal tagines; weddings serve pastilla, mrouzia and a whole lamb.",
    flavours: ["ras el hanout", "preserved lemon", "saffron", "argan oil", "cumin"],
    startHere: [
      { name: "Couscous", slug: "couscous-morocco" },
      { name: "Harira", slug: "harira" },
      { name: "Tagine", slug: "tagine" },
    ],
    shopAbroad:
      "Stock ras el hanout, preserved lemons, couscous (medium), saffron or turmeric, and cumin. A heavy pot with a tight lid stands in for a clay tagine at home.",
  },
  Ghana: {
    intro:
      "Ghanaian cooking is anchored by fermented maize and cassava — kenkey, banku, akple — eaten with intensely peppery soups and shito. Palm nut, groundnut and light tomato soups define the three great soup families, and fufu pounded to order remains the Sunday standard. New cooks looking for Ghanaian food usually start with waakye or banku and tilapia, then add groundnut soup as a weeknight stew.",
    mealStructure: [
      "Breakfast: koko (millet porridge) with koose, or waakye",
      "Lunch: waakye, jollof, or banku with tilapia",
      "Dinner: fufu or omo tuo with soup",
      "Street food: kelewele, bofrot, roasted plantain with groundnuts",
    ],
    festive:
      "Homowo, Odwira and Christmas centre on kpokpoi, oto (mashed yam with palm oil and eggs) and goat light soup shared across compounds.",
    flavours: ["palm nut", "groundnut", "shito", "dried fish", "kpakpo shito chilli"],
    startHere: [
      { name: "Banku and tilapia", slug: "banku-and-tilapia-ghana" },
      { name: "Waakye", slug: "waakye-ghana" },
      { name: "Groundnut soup", slug: "groundnut-soup-ghana" },
      { name: "Banku with okro stew", slug: "banku-okro-stew-ghana" },
    ],
    shopAbroad:
      "Seek fermented corn dough or kenkey mix, shito, smoked fish, palm cream, and groundnut paste. Fresh tilapia can be swapped for other firm white fish when grilling for banku.",
  },
  Kenya: {
    intro:
      "Kenyan food ranges from ugali and sukuma wiki on the highlands to Swahili coastal cooking built on coconut milk, tamarind and pilau spice. Nyama choma — slow-grilled goat with kachumbari — is the national social meal. Beginners should cook ugali with sukuma wiki first, then add pilau or nyama choma for weekends.",
    mealStructure: [
      "Breakfast: uji or chai with mandazi",
      "Lunch: ugali with sukuma wiki, githeri, or pilau at the coast",
      "Dinner: stews with chapati or rice",
      "Weekends: nyama choma with ugali and kachumbari",
    ],
    festive:
      "Christmas and weddings bring pilau, biryani and whole roast goat; coastal Eid tables serve mahamri, mbaazi and viazi karai.",
    flavours: ["coconut milk", "tamarind", "pilau masala", "coriander", "royco-style stews"],
    startHere: [
      { name: "Ugali", slug: "ugali-kenya" },
      { name: "Sukuma wiki", slug: "sukuma-wiki-kenya" },
      { name: "Nyama choma", slug: "nyama-choma" },
      { name: "Pilau", slug: "pilau-kenya" },
    ],
    shopAbroad:
      "Maize meal (fine white), collard greens or kale for sukuma, pilau masala or garam masala, and coconut milk cover most weeknight Kenyan cooking. Goat can be swapped for beef or chicken for nyama choma practice.",
  },
  "South Africa": {
    intro:
      "South African cooking layers Khoisan, Nguni, Cape Malay, Indian and Afrikaner traditions: braai over coals, potjiekos in cast iron, samp and beans, bunny chow in Durban and bobotie with its custard top at the Cape. Start with bobotie or bunny chow, then explore pap sides and braai accompaniments.",
    mealStructure: [
      "Breakfast: mealie pap with milk and sugar, or a full fry-up",
      "Lunch: bunny chow, gatsby, boerewors roll",
      "Dinner: pap and chakalaka with stew, or curry and rice",
      "Weekends: braai as a social event, not just a meal",
    ],
    festive:
      "Heritage Day (National Braai Day), Christmas and weddings feature whole-lamb spit braais, umngqusho, denningvleis and koeksisters or malva pudding to close.",
    flavours: ["braai spice", "Cape Malay curry", "apricot jam", "chakalaka", "rooibos"],
    startHere: [
      { name: "Bobotie", slug: "bobotie" },
      { name: "Bunny chow", slug: "bunny-chow" },
      { name: "Dombolo", slug: "dombolo-steamed-south-africa" },
      { name: "Isijingi", slug: "isijingi-south-africa" },
    ],
    shopAbroad:
      "Curry powder or Cape Malay spice, apricot jam, vinegar, and maize meal cover bobotie and pap. Loaves for bunny chow are ordinary bakery bread; chakalaka loves canned beans and chili.",
  },
  Zambia: {
    intro:
      "Zambian cooking is nshima-centred: a firm maize swallow eaten with relish (ndiwo) of greens, beans, fish or groundnut stews. Katapa (cassava leaves) and wild mushrooms such as tente mark seasonal kitchens from the Copperbelt to the Luangwa.",
    mealStructure: [
      "Breakfast: leftover nshima or tea with bread",
      "Lunch: nshima with greens, beans, or kapenta",
      "Dinner: lighter stews or the same pot stretched further",
      "Weekend: grilled fish or chicken with nshima",
    ],
    festive:
      "Independence gatherings and weddings pile nshima high with chicken, goat and several relishes; fishing communities celebrate with fresh bream.",
    flavours: ["maize meal", "groundnut", "dried fish", "tomato-onion base", "wild greens"],
    startHere: [
      { name: "Nshima", slug: "nshima-zambia" },
      { name: "Katapa", slug: "katapa-zambia" },
      { name: "Lumanda", slug: "lumanda-zambia" },
    ],
    shopAbroad:
      "Fine white maize meal for nshima, peanut butter or groundnuts for relish, dried fish or smoked paprika as a stand-in, and cassava leaves (or spinach) for katapa-style greens.",
  },
  Algeria: {
    intro:
      "Algerian cooking sits between Maghreb couscous kitchens and Saharan spice routes: slow-simmered stews with ras el hanout, chickpeas and dried fruit, charcoal-grilled meats, and breads that stand in for utensils. Coastal tables lean on seafood and olive oil; inland homes keep couscous, chorba and stuffed vegetables at the centre of the week.",
    mealStructure: [
      "Breakfast: kesra or bread with olive oil, dates and coffee or tea",
      "Lunch: the main meal — couscous, chorba, or a vegetable-and-meat stew",
      "Dinner: lighter soups, leftovers, or grilled skewers with salad",
      "Street and café food: mhadjeb, bourek, and sweet mint tea",
    ],
    festive:
      "Ramadan iftars open with chorba and dates; Eid and weddings bring whole couscous trays, mechoui-style roast lamb, and trays of makroud and baklava-style sweets shared across the family.",
    flavours: ["ras el hanout", "cumin", "preserved lemon", "harissa", "olive oil"],
  },
  Tunisia: {
    intro:
      "Tunisian food is Maghreb cooking with a hotter hand: harissa on nearly every table, couscous and lablabi, seafood along the coast, and brick pastry stuffed with egg and tuna. Olive oil, tomato and caraway define the everyday pantry.",
    mealStructure: [
      "Breakfast: bread with olive oil, or lablabi in winter",
      "Lunch: couscous, grilled fish, or ojja with eggs",
      "Dinner: lighter stews, salads and leftover couscous",
      "Street food: fricassé, bambalouni, and brick",
    ],
    festive:
      "Ramadan and Eid tables centre on couscous with meat, sweet pastries and shared pots; coastal celebrations add grilled fish and seasonal fruit.",
    flavours: ["harissa", "caraway", "tomato", "olive oil", "citrus"],
  },
  Uganda: {
    intro:
      "Ugandan cooking is grounded in matooke (steamed green banana), groundnut sauces, millet bread and freshwater fish from the lakes. Rolex wraps, luwombo steamed in banana leaves and muchomo grilled meat mark everyday and celebratory tables alike.",
    mealStructure: [
      "Breakfast: porridge, tea with mandazi, or leftover matooke",
      "Lunch: matooke or posho with groundnut sauce or stew",
      "Dinner: luwombo, fish, or lighter leftovers",
      "Street food: Rolex, muchomo, roasted maize",
    ],
    festive:
      "Weddings and Christmas bring luwombo, whole goat and shared banana-leaf parcels; Independence gatherings lean on grilled meats and matooke mountains.",
    flavours: ["groundnut", "banana leaf", "chili", "curry spice", "smoked fish"],
  },
  Tanzania: {
    intro:
      "Tanzanian food spans highland ugali kitchens and Swahili coastal pilau: coconut milk, cloves and cinnamon on the coast, beans and greens inland, and nyama choma shared at weekend gatherings. Coast cooks should start with pilau or urojo; inland kitchens begin with ugali and a simple stew.",
    mealStructure: [
      "Breakfast: uji or chai with chapati or mandazi",
      "Lunch: ugali with beans, greens, or fish stew",
      "Dinner: pilau, rice, or leftover stew",
      "Coastal snacks: mishkaki, Zanzibar pizza, fresh coconut",
    ],
    festive:
      "Eid and weddings on the coast bring biryani and pilau; inland celebrations feature goat, ugali and shared banana beer or soda.",
    flavours: ["coconut milk", "clove", "cardamom", "pilau masala", "chili"],
    startHere: [
      { name: "Pilau", slug: "pilau-tanzania" },
      { name: "Urojo (Zanzibar mix)", slug: "urojo-tanzania" },
      { name: "Nyama choma", slug: "nyama-choma" },
    ],
    shopAbroad:
      "Pilau masala or whole spices (cumin, cardamom, cinnamon, cloves), coconut milk, and maize meal cover most Tanzanian home cooking. For urojo, potatoes, chickpea flour, and tamarind paste are the diaspora shortcuts.",
  },
  Egypt: {
    intro:
      "Egyptian food is ancient and grain-first: ful medames simmered overnight, koshari layering rice, lentils and pasta, and molokhia cooked to a green velvet. Baladi bread accompanies nearly everything. Begin with ful or koshari, then try hawawshi for a street-food night.",
    mealStructure: [
      "Breakfast: ful medames and taameya with baladi bread",
      "Lunch: the main meal — molokhia, mahshi or koshari",
      "Dinner: lighter mezze, cheese, salads",
      "Street food: hawawshi, kebda, sweet potato in winter",
    ],
    festive:
      "Ramadan iftar begins with dates and qamar al-din; Eid brings fattah with lamb and kahk biscuits. Sham El-Nessim is celebrated with fesikh and spring onions.",
    flavours: ["cumin", "coriander", "garlic and dried mint", "tahina", "dukkah"],
    startHere: [
      { name: "Koshari", slug: "koshari" },
      { name: "Ful medames", slug: "ful-medames" },
      { name: "Hawawshi", slug: "classic-beef-hawawshi" },
    ],
    shopAbroad:
      "Dried fava beans, short pasta, brown lentils, rice, and cumin build koshari and ful. Pita or baladi-style flatbread and a hot tomato-garlic sauce finish most Egyptian plates.",
  },
  Senegal: {
    intro:
      "Senegalese cooking gave West Africa its rice canon: thieboudienne, the national dish of broken rice, fish and tamarind-stuffed vegetables, plus yassa's onion-and-lime lift and mafe's groundnut richness. Start with chicken yassa, then attempt thieboudienne when you have a wide pot.",
    mealStructure: [
      "Breakfast: fondé or bouye porridge, bread with chocolate spread",
      "Lunch: one communal bowl — thieboudienne, yassa or mafe",
      "Dinner: lighter millet dishes such as lakh",
      "Drinks: bissap, bouye and ataya tea in three rounds",
    ],
    festive:
      "Tabaski (Eid al-Adha) means grilled ram and onion yassa; Korité brings lakh, and weddings serve thiakry for dessert.",
    flavours: ["yet and guedj (fermented seafood)", "tamarind", "groundnut", "lime", "nététou"],
    startHere: [
      { name: "Thieboudienne", slug: "thieboudienne" },
      { name: "Chicken yassa", slug: "chicken-yassa-senegal" },
    ],
    shopAbroad:
      "Broken rice or jasmine rice, tamarind paste, mustard and lime for yassa, groundnut paste for mafe, and dried hibiscus for bissap. Smoked fish or anchovy paste can stand in for fermented seafood depth.",
  },
  Madagascar: {
    intro:
      "Malagasy cooking blends Austronesian, African and French island traditions: rice at nearly every meal, leafy greens (brèdes), coconut, and snacks like mofo anana and bonbon coco. Romazava and ravitoto anchor the everyday table.",
    mealStructure: [
      "Breakfast: rice leftover or mofo with coffee",
      "Lunch: vary (rice) with laoka — stews, greens or dried fish",
      "Dinner: lighter soups or leftovers",
      "Snacks: mofo anana, koba, bonbon coco",
    ],
    festive:
      "Famadihana and Independence Day tables lean on zebu stews, rice mountains and shared sweets; coastal towns add seafood and coconut dishes.",
    flavours: ["ginger", "vanilla", "coconut", "brèdes greens", "voatsiperifery pepper"],
  },
  Mauritius: {
    intro:
      "Mauritian Creole cooking is a crossroads of Indian, Chinese, African and French kitchens: dholl puri, vindaye, rougaille, gateaux piments and seafood curries. Chillies, thyme and turmeric travel freely across street stalls and home pots.",
    mealStructure: [
      "Breakfast: farata or bread with chutney",
      "Lunch: dholl puri with gros pois, or rice with curry",
      "Dinner: rougaille, vindaye or Chinese-Mauritian noodles",
      "Street food: gateaux piments, samosas, alouda",
    ],
    festive:
      "Cavadee, Chinese New Year and Christmas each bring their own sweets and feast dishes; weekend beach braais feature grilled fish and salad.",
    flavours: ["thyme", "turmeric", "chilli", "tamarind", "curry leaf"],
  },
  Seychelles: {
    intro:
      "Seychellois Creole food is ocean-first: grilled bourgeois and other reef fish, coconut curry, breadfruit, and tangy satini. French technique meets African and Indian spice on granite islands.",
    mealStructure: [
      "Breakfast: breadfruit or rice leftovers with chutney",
      "Lunch: grilled fish with rice and satini",
      "Dinner: coconut curry, octopus or ladob",
      "Snacks: gateaux, fruit and fresh juice",
    ],
    festive:
      "National Day and family Sundays centre on grilled fish, kari koko and shared rice; Christmas tables add richer stews and sweets.",
    flavours: ["coconut", "chilli", "cinnamon", "fresh lime", "creole spice"],
  },
  "Cape Verde": {
    intro:
      "Cape Verdean (Cabo Verde) cooking is built on cachupa — slow corn, beans and meat or fish — plus rice dishes like djagacida, grilled catch, and Portuguese-Atlantic pantry staples. Island life means improvising with what the sea and market allow.",
    mealStructure: [
      "Breakfast: bread with coffee or leftover cachupa",
      "Lunch: cachupa or rice with beans and fish",
      "Dinner: lighter soups, grilled fish, or djagacida",
      "Drinks: grogue, pontche, and strong coffee",
    ],
    festive:
      "Festas and Independence celebrations bring richer cachupa rica, music and shared plates; Easter and Christmas lean on seafood and sweets.",
    flavours: ["dried corn", "bay leaf", "garlic", "olive oil", "pimenta"],
  },
  "São Tomé and Príncipe": {
    intro:
      "Santomean cooking sits on cocoa islands in the Gulf of Guinea: breadfruit (fruta pão), fish stews, cabidela, and Portuguese-African techniques with palm oil and tropical produce.",
    mealStructure: [
      "Breakfast: bread or leftover starch with tea",
      "Lunch: fish stew or cabidela with rice or breadfruit",
      "Dinner: lighter soups and grilled catch",
      "Snacks: roasted breadfruit and fruit",
    ],
    festive:
      "Independence and feast days highlight seafood, chicken cabidela and shared island sweets; cocoa and coffee culture frames hospitality.",
    flavours: ["palm oil", "chili", "citrus", "smoked fish", "breadfruit"],
  },
  Comoros: {
    intro:
      "Comorian cooking is Swahili-Indian Ocean Creole: coconut rice, grilled fish, mandazi cousins, and fragrant spice blends shared with the coast of East Africa and Madagascar.",
    mealStructure: [
      "Breakfast: bread or fried dough with tea",
      "Lunch: rice with coconut sauce and fish",
      "Dinner: stews, grilled seafood, or leftovers",
      "Snacks: fritters and tropical fruit",
    ],
    festive:
      "Weddings and religious holidays feature large rice trays, meat or fish for guests, and sweet coconut dishes.",
    flavours: ["coconut", "cardamom", "clove", "chili", "lemongrass"],
  },
  "Equatorial Guinea": {
    intro:
      "Equatorial Guinean food spans mainland Fang kitchens and Bioko island tables: peanut sauces, fish, plantain, and Spanish colonial pantry notes over Central African staples.",
    mealStructure: [
      "Breakfast: plantain or bread with tea",
      "Lunch: peanut or palm sauces with fish or meat and starch",
      "Dinner: lighter soups and leftovers",
      "Island tables: more seafood and tropical sides",
    ],
    festive:
      "Independence and family gatherings feature large shared stews; coastal Bioko adds grilled fish and festive rice.",
    flavours: ["groundnut", "palm oil", "chili", "smoked fish", "plantain"],
  },
};

export const buildGenericGuide = (country: string, region?: string | null): CountryGuide => ({
  intro: `${country}'s kitchens draw on the staples, spice traditions and cooking techniques of ${
    region || "the wider region"
  }. The dishes below are documented with their local names, authentic ingredient lists and the cultural occasions they belong to, so you can cook them the way they are cooked at home.`,
  mealStructure: [
    "Breakfast: grain porridges, breads or fried snacks with tea",
    "Main meal: a starch staple served with a stew, sauce or grilled protein",
    "Evening: lighter soups, leftovers reheated, or street food",
    "Shared eating from a communal dish is common at family meals",
  ],
  festive: `Religious holidays, weddings and harvest celebrations in ${country} call for larger cuts of meat, richer sauces and dishes reserved for guests. Look for the festive tag on the recipes below.`,
  flavours: [],
});

export const getCountryGuide = (country: string, region?: string | null): CountryGuide =>
  COUNTRY_GUIDES[country] || buildGenericGuide(country, region);
