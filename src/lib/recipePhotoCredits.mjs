/**
 * Credits for Wikimedia Commons photos we host. The licences require author, licence and source
 * to be shown with the photo. Files live in recipe-images/commons/ and were resized for the web.
 */
const CREDITS = {
  "baklawa": {"author":"Slothtysloth","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Algerian_Baklawa.jpg"},
  "berkoukes-m-hammer": {"author":"Indif","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","source":"https://commons.wikimedia.org/wiki/File:Berkoukes.jpg"},
  "bourek": {"author":"Slothtysloth","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Bourekalgerien.jpg"},
  "bsissa": {"author":"Yamen","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","source":"https://commons.wikimedia.org/wiki/File:Bsissa_11.JPG"},
  "casse-croute-tunisien": {"author":"Emna Mizouni","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Casse-croute_Thon.jpg"},
  "chebakia-algerienne": {"author":"Opsylac","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Griouech_tress%C3%A9e_(griwesh,_griw%C3%A8che).jpg"},
  "doubara": {"author":"Reda Kerbush","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Dobara_dans_la_ville_de_Batna_1.jpg"},
  "ghribia": {"author":"Hloub","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Ghribia_alg%C3%A9rienne.jpg"},
  "harissa": {"author":"Ovva olfa","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:%D9%87%D8%B1%D9%8A%D8%B3%D8%A9_%D8%AF%D9%8A%D8%A7%D8%B1%D9%8A.JPG"},
  "harqma": {"author":"Fatima zahra Charif Khalifi","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Hargma_ou_Pieds_de_veaux.jpg"},
  "kamounia": {"author":"Touzrimounir","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:%D9%83%D9%85%D9%88%D9%86%D9%8A%D8%A9.JPG"},
  "karantika": {"author":"Plwnt","license":"CC0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/","source":"https://commons.wikimedia.org/wiki/File:Karantika_Algerian.jpg"},
  "mafrum": {"author":"אריק","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","source":"https://commons.wikimedia.org/wiki/File:%D7%9E%D7%A4%D7%A8%D7%95%D7%9D_%D7%91%D7%99%D7%AA%D7%99_%D7%9E%D7%A1%D7%95%D7%A8%D7%AA%D7%99.jpg"},
  "makroud-el-assel": {"author":"Sami Mlouhi","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Makroudh_-_%D9%85%D9%82%D8%B1%D9%88%D8%B6_-_Makroud_photo2.jpg"},
  "makroud-el-louse": {"author":"Bigmumy","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Makrout_el_louz_amandes.jpg"},
  "makroudh": {"author":"Zeinebtakouti","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Makroudh_P%C3%A2tisserie_tunisienne_01.jpg"},
  "mechoui-mraoued": {"author":"Andre Piquet","license":"CC BY 3.0","licenseUrl":"https://creativecommons.org/licenses/by/3.0/","source":"https://commons.wikimedia.org/wiki/File:Mechoui.jpg"},
  "mhadjeb": {"author":"Slothtysloth","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Mhajeb1.jpg"},
  "mloukhia": {"author":"Afek91","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/","source":"https://commons.wikimedia.org/wiki/File:Mloukhia_2.jpg"},
  "msemmen": {"author":"Tililen84","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Msemmen_(_r%C3%A9alis%C3%A9es_par_Hadni_S_).jpg"},
  "osbane": {"author":"AmelGhouila","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Tunisian_Osban_couscous.JPG"},
  "tajine-mtewem": {"author":"Slothtysloth","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Mtewemalgerois.jpg"},
  "tajine-zitoun": {"author":"Slothtysloth","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Tajine-zitoune-dzairi.jpg"},
  "frick": {"author":"IssamBarhoumi","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","source":"https://commons.wikimedia.org/wiki/File:Chorba_Frik.jpg"},
};

/**
 * Credit for the photo currently on a recipe. Null when the recipe has since moved to another photo.
 * @param {{ slug?: string|null, image_url?: string|null }|null|undefined} recipe
 * @returns {{ author: string, license: string, licenseUrl: string, source: string }|null}
 */
export function recipePhotoCredit(recipe) {
  if (!recipe?.slug || !String(recipe.image_url || "").includes("/recipe-images/commons/")) return null;
  return CREDITS[recipe.slug] || null;
}
