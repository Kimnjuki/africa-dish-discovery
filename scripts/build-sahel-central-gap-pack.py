#!/usr/bin/env python3
"""Build Sahel/Central Africa gap pack from research Excel + missing IDs."""
from __future__ import annotations

import json
import re
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
XLSX = Path(r"C:\Users\Administrator\Downloads\LadhaQuest_Sahel_Central_Africa_Database.xlsx")
OUT = ROOT / "data" / "sahel-central-gap-pack.json"

# From gap analysis: add missing + distinct partials. Skip weak attributions.
SKIP_IDS = {
    "D029",  # Jollof Rice Mali — weak attribution
    "D114",  # Cachupa STP — Cape Verdean, not STP
    "D101",  # Pate Congo — ambiguous (dough vs peanut stew)
}

# High-uncertainty docs — still add, but flag needs_primary_source
NEEDS_PRIMARY = {
    "D043",
    "D044",
    "D046",
    "D047",
    "D038",
    "D073",
    "D087",
    "D086",
}

# Explicit missing + partial from gap analysis missing_recipes_report / platform_check
ADD_IDS = {
    # Senegal missing
    "D007",
    "D008",
    "D009",
    "D012",
    "R003",
    "R004",
    "R005",
    # Mauritania missing + partial
    "D015",
    "D017",
    "D018",
    "D019",
    "D020",
    "R008",
    "R009",
    "R010",
    # Mali missing + partial
    "D022",
    "D024",
    "D027",
    # D029 skipped
    "R011",
    "R012",
    "R013",
    "R014",
    # Burkina Faso
    "D035",
    "D036",
    "D037",
    "D038",
    "R015",
    "R018",
    "R019",
    # Niger
    "D039",
    "D041",
    "D043",
    "D044",
    "D046",
    "D047",
    "R020",
    "R021",
    "R022",
    "R023",
    "R024",
    # Chad
    "D051",
    "R025",
    "R027",
    # Sudan
    "D056",
    "D057",
    "D058",
    "D060",
    "D061",
    "R029",
    "R031",
    "R032",
    # Cameroon
    "D070",
    "D072",
    "D073",
    "R034",
    "R035",
    "R036",
    "R037",
    "R038",
    # CAR
    "D075",
    "D077",
    "D078",
    "D080",
    "D082",
    "D084",
    "R039",
    "R040",
    "R041",
    "R042",
    "R043",
    "R044",
    # Equatorial Guinea
    "D087",
    "D090",
    "D091",
    "D092",
    "R045",
    "R046",
    "R047",
    "R048",
    # Gabon partial + missing drinks
    "D094",
    "D095",
    "D096",
    "D098",
    "R049",
    "R051",
    # Republic of the Congo
    # D101 skipped
    "D104",
    "R052",
    "R053",
    "R054",
    # DRC
    "D112",
    "R056",
    "R057",
    # Sao Tome
    # D114 skipped
    "D117",
    "D118",
    "R058",
    "R059",
    "R060",
    "R061",
}

# Authentic history / method enrichments keyed by source_id
HISTORY = {
    "D007": "Firire is a Senegalese street staple of whole fried fish, typically thiof or smaller coastal fish, finished with a sharp onion–tomato–chili sauce and eaten with baguette. It belongs to the same coastal grill culture as dibi and yassa, sold from roadside braziers in Dakar and Saint-Louis.",
    "D008": "Pastels (or pastels au poisson) are Portuguese-influenced fried turnovers filled with spiced fish that became a fixture of Senegalese street food. Vendors sell them hot with a chili sauce; they sit beside fataya as everyday snacks rather than ceremonial dishes.",
    "D009": "Fataya are small fried meat or fish turnovers found across Senegal and the Gambia. The thin wheat dough and spicy minced filling make them a market and football-match snack, distinct from larger pastels but sharing the same Portuguese–Sahel pastry lineage.",
    "D012": "Ngalakh is a Senegalese ceremonial porridge of millet couscous (thiéré), peanut paste and baobab fruit pulp, traditionally prepared for Easter by Catholic communities and shared widely. Its sweet–tart profile links millet staples to Sahel fruit and groundnut cuisine.",
    "R003": "Ditakh (Detarium senegalense) juice is a tart green-fruit drink of the Senegalese coast and Casamance, sold beside bissap and bouye. The fruit pulp is diluted and sweetened; it is a local counterpart to baobab juice rather than a commercial soft drink.",
    "R004": "Jus de gingembre is a sharp fresh ginger drink popular across Senegal and Francophone West Africa. It is grated or blended, strained, sweetened and often finished with lemon or pineapple—served ice-cold as a street cooler.",
    "R005": "Ataya (attaya) is the three-glass green-tea ceremony of Senegal and the wider Sahel. Gunpowder green tea is boiled repeatedly with mint and sugar, poured from height to create foam—the first glass bitter, the last sweet—marking hospitality and conversation.",
    "D015": "Mauritanian couscous (often wheat or millet) is a Bidhan and coastal staple served with lamb or vegetable sauce. It sits alongside thiéré and thieboudienne in a cuisine shaped by Saharan pastoralism and Atlantic fishing.",
    "D017": "Samak mutabal reflects Mauritanian coastal fish cookery with Maghrebi spice and herb influence—garlic, coriander, chili and lemon on grilled or pan-fried fish in Nouakchott and Nouadhibou.",
    "D018": "Araz bil khodra is Mauritanian rice with mixed vegetables and optional meat, a home-style one-pot meal that absorbs tomato and onion like related Sahel riz gras preparations.",
    "D019": "Camel with dates is a desert celebration dish among Bidhan communities: lean camel meat slow-cooked with dates, onion and warming spices, expressing Mauritanian oasis and caravan foodways.",
    "D020": "Grilled fish is everyday coastal Mauritanian fare—fresh catch with lemon, garlic and chili—distinct from tomato fish stews and tajine-style preparations of Nouadhibou.",
    "R008": "Mauritanian mint tea follows the Maghrebi three-glass ritual: strong green tea, abundant mint and sugar, poured theatrically. It anchors hospitality across Bidhan social life.",
    "R009": "Baobab (bouye) juice in Mauritania uses the tart fruit pulp of Adansonia digitata, diluted and sweetened—shared with Senegal and Mali as a Sahel refresher rich in vitamin C.",
    "R010": "Bissap (hibiscus) in Mauritania is the same Hibiscus sabdariffa infusion drunk across West Africa, often simpler and sweeter than Senegalese versions with mint.",
    "D022": "Tô (or saghbo) is the dense millet, sorghum or maize paste that is the daily swallow of Mali and the Sahel, eaten by hand with leafy, okra or peanut sauces.",
    "D024": "Riz au gras is Mali’s tomato-rich rice with meat and vegetables—the Malian counterpart to Senegambian jollof/ceebu—cooked until the rice absorbs a fatty, seasoned broth.",
    "D027": "Laakh (lakh) in Mali is a ceremonial millet-and-milk porridge sweetened and served at baptisms and gatherings, closely related to Senegalese lakh/lahadu.",
    "R011": "Bissap in Mali is hibiscus tea often brightened with mint and ginger, sold by street vendors and served at celebrations.",
    "R012": "Djablani (gnamakoudji) is Mali’s fresh ginger drink with lemon and sugar—spicy, cooling and ubiquitous in Bamako markets.",
    "R013": "Tamarind juice (jus de tamarin) is a sweet-sour Sahel cooler made by soaking tamarind pulp, straining and sweetening.",
    "R014": "Ataya in Mali is the same three-pour green-tea hospitality ritual practiced from Senegal to Niger.",
    "D035": "Benkida is a Burkinabé fermented millet porridge, sometimes finished with milk and sugar—related to ben-saalga weaning and breakfast gruels of Ouagadougou.",
    "D036": "Bengfallé is millet couscous of Burkina Faso served with leaf or okra sauce, part of the wider West African thiéré/couscous family.",
    "D037": "Gonré pairs sorghum or millet with leafy sauce in Mossi and related Burkinabé home cooking.",
    "D038": "Zabi is described in regional inventories as a festive millet dish with sauce; documentation is thin and should be confirmed with Burkinabé primary sources.",
    "R015": "Dolo is the women’s-brewed millet or sorghum beer of Burkina Faso, fermented in calabashes and central to market and ritual life—distinct from industrial lager.",
    "R018": "Dégué in Burkina Faso is sweet millet couscous stirred into yogurt or fermented milk, eaten as a snack-drink across the Sahel.",
    "R019": "Gapalo (gapal) is a Fulani-origin soured-milk and millet preparation sold dried or liquid in Burkinabé cities.",
    "D039": "Djerma (Zarma) cuisine of western Niger features millet or rice porridges with savory sauces; platform records split ethnic labels into separate dishes—this entry covers the porridge-and-sauce meal concept.",
    "D041": "Tuwo shinkafa is dense pounded-rice balls eaten with stew across Hausa Niger and northern Nigeria—distinct from maize tuwo masara.",
    "D043": "Dodo (fried plantain) appears in Nigerien street inventories; plantain is less central than farther south, so treat as regional/urban snack pending stronger primary sources.",
    "D044": "Tattabara is listed as flame-grilled flattened pigeon in Niger inventories; documentation is thin—flagged for primary-source review.",
    "D046": "Ishink denotes sorghum, rice or millet served with leaf or meat sauce in Nigerien home cooking; spelling and scope vary by community.",
    "D047": "Arajira is a millet-and-milk dish of Niger, sometimes with dates or cheese—pastoral Sahel comfort food with limited published sources.",
    "R020": "Kunu is a spiced millet or sorghum drink with ginger and cloves, shared with Hausa West Africa and popular in Niger.",
    "R021": "Laban here means chilled or frozen fermented-milk drinks of Sahel pastoral culture, refreshing in hot seasons.",
    "R022": "Tuareg tea (eshahid) is strong green tea with sugar poured in ritual style among Saharan communities of Niger.",
    "R023": "Bissap (cold hibiscus) is drunk in Niger as across the Sahel.",
    "R024": "Lemoun hari is a lemon–ginger sweet tea of Niger, a household cooler and remedy drink.",
    "D051": "Marrara is a festive Chadian (and Sudanese) goat-offal stew with vegetables, prepared for celebrations.",
    "R025": "Gala (bili-bili) is homemade millet or sorghum beer of Chad, related to Sahel dolo traditions.",
    "R027": "Tea (shai) with mint and sugar is daily Chadian hospitality drink alongside karkanji.",
    "D056": "Mullah ahmar is the red minced-meat tomato stew classically paired with asida in Sudanese meals.",
    "D057": "Ful medames in Sudan is mashed fava beans with sesame oil, often topped with egg, cheese and chili—shared Nile-Valley breakfast with a Sudanese plating style.",
    "D058": "Tamiya are Sudanese fried fava-bean fritters (falafel-style), sold as street food with bread and salads.",
    "D060": "Kunafa appears in Sudanese sweet shops as shredded pastry with syrup or cheese—Levantine–Nile Valley dessert adopted in urban Sudan.",
    "D061": "Shieria is sweetened vermicelli cooked with milk and nuts, a Sudanese dessert/iftar dish.",
    "R029": "Jabana coffee is Sudanese coffee brewed in a clay jabana pot, often with spices, central to hospitality.",
    "R031": "Nasha is a fermented sorghum drink of Sudan; alcohol content varies by preparation—confirm before labeling strictly alcoholic.",
    "R032": "Tabaldi is baobab-fruit juice in Sudanese Arabic, the local name for bouye-style drinks.",
    "D070": "Brochettes in Cameroon are charcoal meat skewers with peanut–chili spice rubs, a night-market staple from Yaoundé to Douala.",
    "D072": "Miondo are short fermented cassava sticks of coastal Cameroon, cousin to longer bobolo bâtons, eaten with sauces and fish.",
    "D073": "Sanga is maize and greens cooked in palm-nut juice in Cameroonian home cooking; written sources are relatively thin.",
    "R034": "Ginger juice is a ubiquitous Cameroonian street cooler, grated fresh and sweetened.",
    "R035": "Bili-bili is sorghum beer of northern Cameroon, related to Sahel dolo/gala.",
    "R036": "Odontol is a distilled spirit associated with Cameroon’s eastern forest region—adult beverage.",
    "R037": "Kossam is soured milk of Fulani herders in northern Cameroon, drunk plain or with millet.",
    "R038": "Palm wine (vin de palme) is fresh or fermented palm sap central to forest and coastal Cameroonian social drinking.",
    "D075": "Ngoundja (ngunza) is pounded cassava-leaf stew with peanut and palm oil in the Central African Republic.",
    "D077": "Koko in CAR refers to wild gnetum-leaf stew with peanut and smoked fish—related to Cameroonian eru/okok.",
    "D078": "Kwanga in CAR is fermented cassava paste wrapped and steamed—the Central African cassava bread, distinct from fufu paste.",
    "D080": "Makara are fried leavened dough rounds sold in Bangui markets—everyday street bread/snack.",
    "D082": "Sauce d’arachide is peanut sauce with chicken or beef over rice or gozo, a CAR everyday stew.",
    "D084": "Grilled capitaine (Nile perch) with chili and lime is Bangui riverside classic cookery.",
    "R039": "Karkanji in CAR is hibiscus drink with ginger and cloves—the Central African name for bissap/karkadé.",
    "R040": "Ginger beer in CAR is a fizzy sweet-spicy ginger cooler.",
    "R041": "Palm wine (kangoya) in CAR may be flavoured with bitter bark; fresh or fermented palm sap.",
    "R042": "Banana wine is fermented banana drink of forest Central Africa.",
    "R043": "Bili-bili in CAR is sour red millet beer often served warm.",
    "R044": "Ngbako is a spirit distilled from cassava and maize in CAR—strong adult drink.",
    "D087": "Mbinga is an Equatoguinean okra, palm-oil and meat/fish stew; published detail is limited.",
    "D090": "Peanut stew (sopa de cacahuete) in Equatorial Guinea continues the West–Central African groundnut-sauce tradition with Spanish naming.",
    "D091": "Fish in leaves (pescado en hoja) wraps seasoned fish—often with pumpkin seeds—in leaves for grilling or steaming.",
    "D092": "Guinea fowl paella blends Spanish rice technique with local guinea fowl in Equatorial Guinea’s creole cuisine.",
    "R045": "Malamba is fermented palm sap of Equatorial Guinea.",
    "R046": "Tope is fresh palm wine in Equatorial Guinea.",
    "R047": "Osang is a herbal tea from dried local leaves in Equatorial Guinea.",
    "R048": "Ginger drink is a sweet-spicy infusion common in Equatoguinean homes and markets.",
    "D094": "Poisson à l’étouffée is Gabonese fish smothered with leaves, pepper and aromatics—forest-coast technique distinct from salted fish with plantain.",
    "D095": "Odika chicken uses wild mango seed (odika/‘chocolate tree’) paste as a thick, distinctive Gabonese sauce.",
    "D096": "Manioc (cassava) boiled or pounded is the daily starch of Gabon, served with nyembwe, leaf stews and sauces.",
    "D098": "Plantain—boiled, fried or roasted—is the companion starch to Gabonese stews and grills.",
    "R049": "Bissap (hibiscus) is drunk in Gabon as across Central and West Africa.",
    "R051": "Palm wine remains a Gabonese social drink from fresh or fermented palm sap.",
    "D104": "Smoked river fish is everyday Congolese protein, eaten with cassava bread or plantain—foundation of many sauces.",
    "R052": "Karkanji is hibiscus drink in the Republic of the Congo.",
    "R053": "Palm wine is widely tapped and shared in Congo-Brazzaville.",
    "R054": "Sweet tea with milk is a common Congolese café and home drink.",
    "D112": "Bitoke refers to steamed green plantain in Congolese (DRC) cooking, a soft starch side to sauces.",
    "R056": "Tangawisi is the Congolese ginger tonic drink—grated ginger, sugar, lemon—sold in sachets and bars.",
    "R057": "Kanyanga is a distilled sugarcane or grain spirit of the DRC—strong illicit or artisanal alcohol.",
    "D117": "Grilled safou (African pear, Dacryodes edulis) is a beloved Central African snack, common in São Tomé markets as elsewhere in the Congo Basin.",
    "D118": "Local bananas grilled or boiled are everyday São Tomé snacks and sides alongside breadfruit and plantain.",
    "R058": "Palm wine (vinho de palma) is traditional on São Tomé and Príncipe.",
    "R059": "Cacharamba is São Tomé’s sugarcane distillate, related to rum/aguardente traditions.",
    "R060": "Gravana rum is sugarcane spirit associated with the dry (gravana) season on São Tomé.",
    "R061": "Ponche mixes honey and aguardente into a sweet local punch/liqueur of São Tomé.",
}

STEPS = {
    "drink_hibiscus": [
        "Rinse dried hibiscus calyces and cover with water.",
        "Bring to a boil, then simmer 10–15 minutes until deep red.",
        "Strain; stir in sugar to taste while warm.",
        "Optional: add mint, ginger or cloves and steep briefly.",
        "Chill and serve over ice.",
    ],
    "drink_ginger": [
        "Peel and grate or blend fresh ginger with water.",
        "Strain through cloth or a fine sieve.",
        "Sweeten with sugar or honey.",
        "Add lemon or lime juice to brighten.",
        "Chill thoroughly before serving.",
    ],
    "drink_tea_ataya": [
        "Boil gunpowder green tea leaves in a small pot with water.",
        "Add fresh mint and generous sugar.",
        "Pour between pot and glass from height to foam.",
        "Return liquid to the pot and repeat for three successive glasses.",
        "Serve the first glass strongest, the last sweetest.",
    ],
    "drink_palm": [
        "Collect fresh palm sap from a tapped palm.",
        "Drink immediately for a sweet, lightly fizzy sap.",
        "Or allow natural fermentation for a few hours to a day for palm wine.",
        "Serve at ambient temperature in a calabash or bottle.",
    ],
    "staple_paste": [
        "Bring water to a boil in a heavy pot.",
        "Rain in millet, sorghum or maize flour while stirring vigorously.",
        "Cook to a stiff, smooth paste that pulls from the pot.",
        "Shape into a dome or balls.",
        "Serve hot with sauce for dipping.",
    ],
    "stew_general": [
        "Heat oil and soften onion, garlic and chili.",
        "Add tomato and cook down to a thick base.",
        "Add main protein and brown lightly.",
        "Stir in remaining vegetables or thickeners (peanut, okra, leaves).",
        "Simmer until tender and sauce coats the spoon.",
        "Adjust salt and chili; serve with the traditional starch.",
    ],
    "fried_snack": [
        "Prepare a seasoned filling and cool it.",
        "Roll thin wheat dough and cut circles.",
        "Fill, seal edges firmly, and rest briefly.",
        "Deep-fry in hot oil until golden.",
        "Drain and serve hot with chili sauce.",
    ],
    "default": [
        "Prepare and wash all ingredients.",
        "Build a seasoned aromatic base with onion and spices.",
        "Cook the main components until tender.",
        "Adjust seasoning to taste.",
        "Serve with the traditional accompaniment for the region.",
    ],
}


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = s.replace("é", "e").replace("è", "e").replace("ê", "e").replace("à", "a")
    s = s.replace("á", "a").replace("í", "i").replace("ó", "o").replace("ú", "u")
    s = s.replace("ñ", "n").replace("ç", "c").replace("ô", "o").replace("û", "u")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def country_slug(country: str) -> str:
    return slugify(country)


def parse_ingredients(raw: str | None) -> list[dict]:
    if not raw:
        return [{"name": "salt", "quantity": "to taste"}]
    parts = [p.strip() for p in str(raw).split(",") if p.strip()]
    out = []
    for p in parts:
        out.append({"name": p, "quantity": ""})
    if not out:
        out = [{"name": "salt", "quantity": "to taste"}]
    return out


def dietary_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [x.strip() for x in str(raw).split(",") if x.strip()]


def allergen_from_ingredients(ings: list[dict], alcohol: bool = False) -> list[str]:
    blob = " ".join(i["name"].lower() for i in ings)
    tags = []
    if any(x in blob for x in ("fish", "thiof", "shrimp", "crab")):
        tags.append("fish")
    if "peanut" in blob or "arachide" in blob:
        tags.append("peanuts")
    if any(x in blob for x in ("milk", "yogurt", "cheese", "ghee")):
        tags.append("milk")
    if any(x in blob for x in ("wheat", "flour", "pastry", "vermicelli", "bread")):
        tags.append("gluten")
    if "mustard" in blob:
        tags.append("mustard")
    if "sesame" in blob:
        tags.append("sesame")
    if "egg" in blob:
        tags.append("eggs")
    if alcohol:
        tags.append("alcohol")
    return tags


def pick_steps(source_id: str, is_drink: bool, name: str, drink_type: str, alcohol: bool) -> list[dict]:
    key = "default"
    n = name.lower()
    dt = (drink_type or "").lower()
    if is_drink:
        if "hibiscus" in dt or "bissap" in n or "karkan" in n or "karkad" in n or "folere" in n:
            key = "drink_hibiscus"
        elif "ginger" in dt or "ginger" in n or "djablani" in n or "tangawisi" in n or "gingembre" in n or "lemoun" in n:
            key = "drink_ginger"
        elif "tea" in dt or "ataya" in n or "tuareg" in n or n == "tea" or "osang" in n:
            key = "drink_tea_ataya"
        elif "palm" in dt or "palm" in n or "malamba" in n or "tope" in n:
            key = "drink_palm"
        elif alcohol and ("beer" in dt or "dolo" in n or "bili" in n or "gala" in n):
            key = "default"
            steps = [
                "Malt millet or sorghum and mash with water.",
                "Allow natural or pitched fermentation in a clean vessel.",
                "Strain when sour-sweet and lightly alcoholic.",
                "Serve fresh; dolo-style beers do not keep long.",
            ]
            return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]
        elif alcohol and ("spirit" in dt or "rum" in dt or "liqueur" in dt):
            steps = [
                "Ferment a sugarcane, grain or fruit mash.",
                "Distill carefully in a traditional still.",
                "Rest and dilute to drinking strength if needed.",
                "Serve in small measures; these are strong spirits.",
            ]
            return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]
    else:
        if any(x in n for x in ("pastel", "fataya", "makara")):
            key = "fried_snack"
        elif any(x in n for x in ("to", "tô", "tuwo", "gozo", "fufu", "kwanga", "manioc", "miondo", "bitoke")) and "sauce" not in n:
            if n in ("to", "tô") or n.startswith("to ") or "tuwo" in n or n == "manioc":
                key = "staple_paste"
            else:
                key = "staple_paste" if "miondo" not in n else "default"
        elif any(x in n for x in ("stew", "sauce", "mullah", "mafe", "peanut", "marrara", "mbinga", "sanga", "ngoundja", "koko")):
            key = "stew_general"
        else:
            key = "stew_general" if not any(x in n for x in ("dodo", "safou", "plantain", "banana", "firire", "brochette", "grilled", "fish in leaves", "capitaine")) else "default"
            if "firire" in n:
                steps = [
                    "Score and season whole fish with salt, chili and lemon.",
                    "Deep-fry or pan-fry until the skin is crisp.",
                    "In a separate pan, cook onion, tomato and chili into a sharp sauce.",
                    "Spoon sauce over the fish.",
                    "Serve with baguette or rice.",
                ]
                return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]
            if "brochette" in n:
                steps = [
                    "Cube beef or goat and toss with peanut, chili and ginger rub.",
                    "Thread onto skewers.",
                    "Charcoal-grill, turning until cooked through.",
                    "Serve hot with raw onion and chili.",
                ]
                return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]
            if "dodo" in n or "plantain" in n or "safou" in n or n == "banana":
                steps = [
                    "Prepare the fruit (peel plantain/banana or wash safou).",
                    "Fry, boil, roast or grill according to the dish.",
                    "Season lightly with salt if savory.",
                    "Serve as snack or side.",
                ]
                return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]
            if "miondo" in n or "kwanga" in n or "chikwang" in n:
                steps = [
                    "Soak and ferment cassava until soft and tangy.",
                    "Pound or mash to a smooth paste.",
                    "Wrap tightly in leaves into sticks or loaves.",
                    "Steam until set and cooked through.",
                    "Serve sliced with sauces or stews.",
                ]
                return [{"step": i + 1, "instruction": s} for i, s in enumerate(steps)]

    seq = STEPS.get(key, STEPS["default"])
    return [{"step": i + 1, "instruction": s} for i, s in enumerate(seq)]


def map_category(is_drink: bool, category: str | None, item_hint: str | None) -> str:
    if is_drink:
        return "Drink"
    c = (category or item_hint or "Main").strip()
    mapping = {
        "Main dish": "Meal",
        "Main": "Meal",
        "Street Food": "Snack / Street",
        "Snack": "Snack / Street",
        "Staple": "Staple / Side",
        "Porridge": "Staple / Side",
        "Bread": "Staple / Side",
        "Breakfast": "Meal",
        "Dessert": "Dessert",
    }
    return mapping.get(c, c if c in ("Meal", "Dessert", "Snack / Street", "Staple / Side", "Condiment / Sauce") else "Meal")


def load_sheet(ws, id_key: str) -> dict[str, dict]:
    rows = list(ws.iter_rows(values_only=True))
    headers = [str(h).strip() if h else "" for h in rows[0]]
    out = {}
    for row in rows[1:]:
        if not row or not row[0]:
            continue
        d = {headers[i]: row[i] for i in range(len(headers))}
        out[str(d[id_key]).strip()] = d
    return out


def main() -> None:
    wb = openpyxl.load_workbook(XLSX, data_only=True)
    dishes = load_sheet(wb["Dishes"], "dish_id")
    drinks = load_sheet(wb["Drinks"], "drink_id")

    pack_dishes = []
    pack_recipes = []
    skipped = []
    missing_ids = []

    for sid in sorted(ADD_IDS):
        if sid in SKIP_IDS:
            skipped.append({"id": sid, "reason": "quality_flag_skip"})
            continue
        is_drink = sid.startswith("R")
        src = drinks.get(sid) if is_drink else dishes.get(sid)
        if not src:
            missing_ids.append(sid)
            continue

        name = str(src["name"]).strip()
        country = str(src["country"]).strip()
        region = str(src.get("region") or ("Sahel" if country in {
            "Senegal", "Mauritania", "Mali", "Burkina Faso", "Niger", "Chad", "Sudan"
        } else "Central Africa")).strip()
        local = src.get("local_name")
        local_name = str(local).strip() if local else None
        desc = str(src.get("description") or "").strip()
        ings = parse_ingredients(src.get("key_ingredients"))
        alcohol = False
        drink_type = ""
        if is_drink:
            alcohol = str(src.get("alcohol_status") or "").lower().startswith("alcoholic")
            drink_type = str(src.get("type") or "")
            dietary = ["alcohol-free"] if not alcohol else []
            category_src = drink_type
            item_type_hint = "Drink"
        else:
            dietary = dietary_list(src.get("dietary_tags"))
            category_src = str(src.get("category") or "Main")
            item_type_hint = "Meal"

        category = map_category(is_drink, category_src, item_type_hint)
        slug = f"{slugify(name)}-{country_slug(country)}"
        # avoid ultra-generic collisions
        if name.lower() in {"tea", "banana", "plantain", "manioc", "couscous", "grilled fish", "smoked fish", "peanut stew"}:
            slug = f"{slugify(name)}-{country_slug(country)}"

        summary = desc or f"Traditional {name} from {country}."
        history = HISTORY.get(sid, summary + f" Documented in LadhaQuest Sahel & Central Africa research database v1.0 for {country}.")
        source_url = str(src.get("source_url") or "").strip() or None
        history_sources = []
        if source_url:
            history_sources.append(
                {"url": source_url, "type": "secondary_web", "used_for": "research database v1.0 baseline"}
            )
        history_sources.append(
            {
                "url": "LadhaQuest_Sahel_Central_Africa_Database.xlsx",
                "type": "internal_research_db",
                "used_for": "catalogue skeleton + gap fill 2026-12-10",
            }
        )

        vstatus = "needs_primary_source" if sid in NEEDS_PRIMARY else "unverified_secondary_source"
        allergen = allergen_from_ingredients(ings, alcohol=alcohol)
        steps = pick_steps(sid, is_drink, name, drink_type, alcohol)
        tags = [country, region]
        if is_drink:
            tags.extend(["drinks", drink_type.lower() if drink_type else "beverage"])
        else:
            tags.append(category.lower())
        if local_name and local_name.lower() != name.lower():
            tags.append(local_name)

        safety = None
        if alcohol:
            safety = "Alcoholic beverage: show age gate / adult-only flag."
            if "alcohol" not in allergen:
                allergen.append("alcohol")

        dish_row = {
            "name": name,
            "slug": slug,
            "country": country,
            "region": region,
            "continent": "Africa",
            "summary": summary,
            "original_name_native": local_name,
            "cultural_significance": history[:400],
            "cultural_sources": history_sources,
            "_source_id": sid,
        }

        recipe_row = {
            "name": name,
            "slug": slug,
            "dish_slug": slug,
            "country": country,
            "continent": "Africa",
            "is_african": True,
            "cuisine_type": country,
            "category": category,
            "summary": summary,
            "brief_description": summary,
            "ingredients": ings,
            "steps": steps,
            "tags": tags,
            "dietary_tags": dietary,
            "allergen_tags": allergen,
            "occasion_tags": [],
            "history": history,
            "history_sources": history_sources,
            "is_verified_authentic": False,
            "verification_status": vstatus,
            "safety_notes": safety,
            "item_type": "drink" if is_drink else "dish",
            "difficulty": "Easy" if is_drink or category in ("Snack / Street", "Staple / Side", "Dessert") else "Medium",
            "servings": 4 if not is_drink else 2,
            "prep_time_minutes": 15 if is_drink else 25,
            "cook_time_minutes": 20 if is_drink else 45,
            "_source_id": sid,
            "_record_kind": "drink" if is_drink else "dish",
            "_alcohol_status": "alcoholic" if alcohol else "non-alcoholic" if is_drink else None,
            "_extra": {"local_names": [local_name] if local_name else []},
        }

        pack_dishes.append(dish_row)
        pack_recipes.append(recipe_row)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    pack = {
        "meta": {
            "title": "LadhaQuest Sahel & Central Africa gap fill",
            "generated": "2026-12-10",
            "source_xlsx": str(XLSX),
            "add_ids_requested": len(ADD_IDS),
            "skipped_quality": skipped,
            "missing_from_xlsx": missing_ids,
            "dish_count": len(pack_dishes),
            "recipe_count": len(pack_recipes),
        },
        "dishes": pack_dishes,
        "recipes": pack_recipes,
    }
    OUT.write_text(json.dumps(pack, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT}")
    print(f"recipes={len(pack_recipes)} skipped={len(skipped)} missing_xlsx={missing_ids}")


if __name__ == "__main__":
    main()
