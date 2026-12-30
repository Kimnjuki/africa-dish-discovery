export const ACADEMY_LESSONS = [
    {
        slug: "mise-en-place-african-kitchen",
        title: "Mise en place for African stews and sauces",
        category: "fundamentals",
        summary: "Chop, measure, and stage peppers, onions, and spices before the oil hits the pan.",
        minutes: 6,
        body: [
            "African stews move fast once oil is hot. Blend or chop tomatoes, peppers, onions, garlic, and ginger before you start heating anything.",
            "Portion spices into small bowls: berbere, curry powder, suya spice, iru, or salt separately so you do not scramble mid-cook.",
            "Keep a cup of water nearby for degazing paste and adjusting thickness without leaving the stove.",
        ],
        relatedPaths: [
            { href: "/nigerian-recipes", label: "Nigerian recipes" },
            { href: "/west-african-recipes", label: "West African recipes" },
        ],
    },
    {
        slug: "know-your-heat-jiko-gas-electric",
        title: "Know your heat: jiko, charcoal, gas, and electric",
        category: "heat",
        summary: "Match pot size and flame so jollof does not burn and ugali firms without lumps.",
        minutes: 7,
        body: [
            "Charcoal and jiko give steady radiant heat — great for grilling and long stews, but watch hot spots under thin pots.",
            "Gas responds quickly; use medium for pepper bases and lower for steaming rice covered.",
            "Electric and induction need a minute to change temperature — preheat pans and avoid constant knob fiddling.",
        ],
        relatedPaths: [
            { href: "/fuel-saving-cooking", label: "Fuel-saving cooking hub" },
            { href: "/guides/jollof-vs-fried-rice", label: "Jollof vs fried rice" },
        ],
    },
    {
        slug: "tempering-spices-and-pepper-bases",
        title: "Tempering spices and building pepper bases",
        category: "flavors",
        summary: "Fry pastes until oil separates for deeper jollof, stew, and wot flavor.",
        minutes: 8,
        body: [
            "Blend or grate aromatics smooth. Fry in oil until the raw smell fades and oil beads on top — that is your flavor foundation.",
            "Whole spices (cumin, cloves, cardamom) bloom in oil briefly before wet ingredients join.",
            "Taste salt after reducing; pepper bases concentrate as water cooks off.",
        ],
        relatedPaths: [
            { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
            { href: "/african-ingredients", label: "Ingredients & spices" },
        ],
    },
    {
        slug: "ugali-and-swallow-texture",
        title: "Getting ugali and swallow texture right",
        category: "doughs",
        summary: "Ratio, stirring direction, and rest time make firm maize swallows scoop sauces cleanly.",
        minutes: 6,
        body: [
            "Start with boiling water, rain in flour while stirring to avoid lumps, then add more flour until the dough pulls from the pot.",
            "Press and fold rather than whisking once thick. Cover 1–2 minutes to steam through.",
            "Fufu and banku need stretch; ugali should slice clean. See the ugali vs fufu guide for regional pairings.",
        ],
        relatedPaths: [
            { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
            { href: "/african-staple-foods", label: "African staple foods" },
        ],
    },
    {
        slug: "safe-fermentation-basics",
        title: "Safe fermentation basics for home cooks",
        category: "safety",
        summary: "Clean tools, sensible times, and when to discard — for injera batter, banku dough, and pickles.",
        minutes: 7,
        body: [
            "Use clean bowls and utensils. Room-temperature fermentation needs airflow but not dust.",
            "Trust smell and look: pleasant sour is good; rotting or unusual colors mean start over.",
            "When unsure, buy commercial injera or starter cultures and follow recipe timing closely.",
        ],
        relatedPaths: [
            { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
            { href: "/ghanaian-recipes", label: "Ghanaian recipes" },
        ],
    },
    {
        slug: "diaspora-grocery-strategy",
        title: "Diaspora grocery strategy: one specialty item at a time",
        category: "fundamentals",
        summary: "Build an African pantry abroad without buying everything on day one.",
        minutes: 5,
        body: [
            "Week 1: good paprika/cayenne, peanut butter, canned tomatoes, maize flour or rice.",
            "Week 2: one specialty — berbere, egusi, or suya spice — and cook two recipes that use it.",
            "Use LadhaQuest substitutions when markets are far; freeze greens and peppers for later.",
        ],
        relatedPaths: [
            { href: "/african-diaspora-recipes", label: "Diaspora cooking" },
            { href: "/african-ingredients", label: "Ingredient swaps" },
        ],
    },
];
export function getAcademyLesson(slug) {
    return ACADEMY_LESSONS.find((l) => l.slug === slug) || null;
}
