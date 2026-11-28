/** F31 — Free starter e-cookbook as printable HTML / text download after newsletter signup. */

export const EBOOK_RECIPES = [
  { name: "Nigerian Jollof Rice", path: "/recipe/jollof-rice-nigeria" },
  { name: "Egusi Soup", path: "/recipe/egusi-soup-nigeria" },
  { name: "Kenyan Beef Stew with Ugali", path: "/recipe/beef-stew-ugali-kenya" },
  { name: "Ethiopian Doro Wat", path: "/recipe/doro-wat-ethiopia" },
  { name: "Injera", path: "/recipe/ethiopian-injera" },
  { name: "Ghanaian Banku & Tilapia", path: "/recipe/banku-and-tilapia-ghana" },
  { name: "Senegalese Chicken Yassa", path: "/recipe/chicken-yassa-senegal" },
  { name: "South African Bobotie", path: "/recipe/bobotie-south-africa" },
  { name: "Egyptian Koshari", path: "/recipe/egyptian-koshari" },
  { name: "Moroccan Couscous", path: "/recipe/couscous-morocco" },
  { name: "Nigerian Suya", path: "/recipe/suya-nigeria" },
  { name: "Bunny Chow", path: "/recipe/bunny-chow" },
];

export function downloadStarterEbook() {
  const site = "https://www.ladhaquest.com";
  const lines = [
    "LadhaQuest Starter African Cookbook",
    "===================================",
    "",
    "Thank you for joining the LadhaQuest newsletter.",
    "Here are 12 landmark African recipes to start cooking tonight:",
    "",
    ...EBOOK_RECIPES.map((r, i) => `${i + 1}. ${r.name}\n   ${site}${r.path}`),
    "",
    "More guides:",
    `- Academy: ${site}/academy`,
    `- Diaspora cooking: ${site}/african-diaspora-recipes`,
    `- Fuel-saving tips: ${site}/fuel-saving-cooking`,
    "",
    "Unsubscribe anytime via your email preferences.",
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ladhaquest-starter-african-cookbook.txt";
  a.click();
  URL.revokeObjectURL(url);
}
