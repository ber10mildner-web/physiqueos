/**
 * Family recipe ideas written for a Thermomix (TM5 or newer; other cooking food
 * processors work similarly, speeds may differ). Visely's own recipes, written
 * from scratch, no content from Cookidoo or other recipe platforms.
 *
 * - Four servings, sized so the mixing bowl stays under its 2.2 l maximum.
 * - Ingredients only from Visely's basic foods (USDA SR28), so every nutrient
 *   value comes from a database. Sides that are cooked in the Varoma or the
 *   simmering basket (rice, potatoes, vegetables) are listed with their cooked
 *   weight, so the dish weight matches the plate.
 * - Water that boils off while simmering is an estimate (evaporatesG); meat or
 *   fish steamed in the Varoma lose juice into the cooking water (loss).
 * - Steps name the Thermomix setting separately (tm), so the app shows it as a chip.
 */
import type { IdeaDef } from "./catalog";

export const THERMOMIX_IDEAS: IdeaDef[] = [
  {
    slug: "tm-bolognese-gemuese",
    name: { de: "Bolognese mit viel Gemüse", en: "Bolognese with lots of vegetables" },
    servings: 4,
    minutes: 40,
    thermomix: true,
    evaporatesG: 150,
    ingredients: [["11282", 100], ["11215", 6], ["11124", 150], ["11143", 100], ["04053", 10], ["23557", 500], ["11547", 500], ["11531", 400], ["11546", 30], ["02047", 4], ["02030", 1]],
    steps: [
      { de: "Zwiebel, Knoblauch, Karotte und Sellerie in groben Stücken in den Mixtopf geben, zerkleinern und mit dem Spatel nach unten schieben.", en: "Put onion, garlic, carrot and celery in rough pieces into the bowl, chop and scrape down with the spatula.", tm: { sec: 5, speed: 5 } },
      { de: "Öl dazugeben und dünsten.", en: "Add the oil and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Hackfleisch dazugeben und ohne Messbecher anbraten.", en: "Add the minced beef and brown it without the measuring cup.", tm: { min: 5, temp: 120, reverse: true, speed: "spoon" } },
      { de: "Passierte und gehackte Tomaten, Tomatenmark, Salz und Pfeffer dazugeben. Garkörbchen statt Messbecher als Spritzschutz auf den Deckel stellen und köcheln lassen.", en: "Add passata, canned tomatoes, tomato paste, salt and pepper. Put the simmering basket on the lid instead of the measuring cup as a splash guard and simmer.", tm: { min: 25, temp: 100, reverse: true, speed: "spoon" } },
      { de: "Währenddessen Vollkornspaghetti im Topf kochen (etwa 80 g roh pro Person) und extra eintragen.", en: "Meanwhile boil wholewheat spaghetti in a pot (about 80 g dry per person) and log them separately." },
    ],
  },
  {
    slug: "tm-haehnchen-reis-varoma",
    name: { de: "Hähnchen mit Reis, Brokkoli & Karotten aus dem Varoma", en: "Steamed chicken with rice, broccoli & carrots" },
    servings: 4,
    minutes: 35,
    thermomix: true,
    ingredients: [["05062", 600, 0.25], ["20445", 700], ["11091", 400], ["11125", 300], ["01117", 300], ["11297", 10], ["11156", 10], ["09152", 15], ["02047", 3]],
    steps: [
      { de: "Petersilie und Schnittlauch in den trockenen Mixtopf geben und zerkleinern.", en: "Put parsley and chives into the dry bowl and chop.", tm: { sec: 3, speed: 8 } },
      { de: "Joghurt, Zitronensaft und eine Prise Salz dazugeben, verrühren und den Dip umfüllen. Mixtopf ausspülen.", en: "Add yoghurt, lemon juice and a pinch of salt, stir and transfer the dip. Rinse the bowl.", tm: { sec: 10, speed: 3 } },
      { de: "1000 g Wasser in den Mixtopf füllen (wird später abgegossen). {{280}} Reis im Garkörbchen abspülen und einhängen.", en: "Pour 1000 g water into the bowl (drained later). Rinse {{280}} rice in the simmering basket and insert it." },
      { de: "Hähnchenbrust in 1–2 cm dicke Streifen schneiden, leicht salzen und in den Varoma-Behälter legen. Brokkoliröschen und Karottenscheiben auf den Einlegeboden geben. Varoma aufsetzen und garen.", en: "Cut the chicken breast into 1–2 cm strips, salt lightly and put them into the Varoma dish. Put broccoli florets and carrot slices on the Varoma tray. Put the Varoma on and steam.", tm: { min: 25, temp: "varoma", speed: 1 } },
      { de: "Prüfen, ob das Hähnchen innen durch ist (nicht mehr rosa, mindestens 75 °C im Kern), sonst ein paar Minuten weitergaren. Reis mit dem Spatel herausheben und alles mit dem Kräuter-Joghurt servieren.", en: "Check that the chicken is cooked through (no longer pink, at least 75 °C inside), otherwise steam a few more minutes. Lift out the rice with the spatula and serve everything with the herb yoghurt." },
    ],
  },
  {
    slug: "tm-rote-linsen-dal",
    name: { de: "Rote-Linsen-Dal mit Kokos & Spinat", en: "Red lentil dal with coconut & spinach" },
    servings: 4,
    minutes: 30,
    thermomix: true,
    evaporatesG: 100,
    ingredients: [["11282", 120], ["11215", 9], ["11216", 15], ["04582", 15], ["02043", 3], ["02028", 2], ["16144", 250], ["11531", 400], ["12118", 200], ["06700", 700], ["11457", 150], ["09152", 15]],
    steps: [
      { de: "Zwiebel, Knoblauch und Ingwer in den Mixtopf geben und zerkleinern.", en: "Put onion, garlic and ginger into the bowl and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Öl, Kurkuma und Paprikapulver dazugeben und dünsten.", en: "Add oil, turmeric and paprika and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Linsen in einem Sieb abspülen, mit Tomaten, Kokosmilch und Brühe dazugeben. Garkörbchen als Spritzschutz auf den Deckel stellen und kochen.", en: "Rinse the lentils in a sieve, add them with tomatoes, coconut milk and broth. Put the simmering basket on the lid as a splash guard and cook.", tm: { min: 18, temp: 100, reverse: true, speed: 1 } },
      { de: "Spinat dazugeben und zusammenfallen lassen.", en: "Add the spinach and let it wilt.", tm: { min: 2, temp: 100, reverse: true, speed: "spoon" } },
      { de: "Mit Zitronensaft abschmecken. Dazu passen Reis oder Fladenbrot: extra eintragen.", en: "Season with lemon juice. Rice or flatbread go well with it: log them separately." },
    ],
  },
  {
    slug: "tm-kuerbis-linsen-suppe",
    name: { de: "Kürbis-Karotten-Suppe mit roten Linsen", en: "Pumpkin & carrot soup with red lentils" },
    servings: 4,
    minutes: 35,
    thermomix: true,
    evaporatesG: 50,
    ingredients: [["11282", 80], ["11216", 15], ["04053", 10], ["11422", 600], ["11124", 200], ["16144", 100], ["06700", 800], ["12118", 100], ["12014", 20]],
    steps: [
      { de: "Zwiebel und Ingwer in den Mixtopf geben und zerkleinern.", en: "Put onion and ginger into the bowl and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Öl dazugeben und dünsten.", en: "Add the oil and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Kürbis (Hokkaido kann mit Schale bleiben) und Karotten in Stücken dazugeben und zerkleinern.", en: "Add pumpkin (Hokkaido can keep its skin) and carrots in pieces and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Abgespülte Linsen und Brühe dazugeben und kochen.", en: "Add the rinsed lentils and the broth and cook.", tm: { min: 20, temp: 100, speed: 1 } },
      { de: "Kokosmilch dazugeben, Messbecher einsetzen und pürieren, dabei die Stufe langsam von 5 auf 10 steigern (heiße Flüssigkeit).", en: "Add the coconut milk, insert the measuring cup and blend, raising the speed slowly from 5 to 10 (hot liquid).", tm: { min: 1, speed: 10 } },
      { de: "Mit Kürbiskernen bestreut servieren.", en: "Serve sprinkled with pumpkin seeds." },
    ],
  },
  {
    slug: "tm-chili-con-carne",
    name: { de: "Chili con Carne mit Bohnen & Mais", en: "Chili con carne with beans & corn" },
    servings: 4,
    minutes: 40,
    thermomix: true,
    evaporatesG: 100,
    ingredients: [["11282", 100], ["11215", 6], ["11821", 200], ["04582", 10], ["23557", 500], ["11546", 30], ["11531", 400], ["11547", 200], ["16033", 400], ["11168", 200], ["02028", 5], ["02047", 4]],
    steps: [
      { de: "Zwiebel und Knoblauch in den Mixtopf geben und zerkleinern.", en: "Put onion and garlic into the bowl and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Paprika in Stücken dazugeben und grob zerkleinern.", en: "Add the bell pepper in pieces and chop coarsely.", tm: { sec: 4, speed: 4 } },
      { de: "Öl dazugeben und dünsten.", en: "Add the oil and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Hackfleisch dazugeben und ohne Messbecher anbraten.", en: "Add the minced beef and brown it without the measuring cup.", tm: { min: 5, temp: 120, reverse: true, speed: "spoon" } },
      { de: "Tomatenmark, gehackte und passierte Tomaten, Paprikapulver und Salz dazugeben. Garkörbchen als Spritzschutz auf den Deckel stellen und köcheln lassen.", en: "Add tomato paste, canned tomatoes, passata, paprika and salt. Put the simmering basket on the lid as a splash guard and simmer.", tm: { min: 20, temp: 100, reverse: true, speed: "spoon" } },
      { de: "Abgetropfte Bohnen und Mais dazugeben und erwärmen. Wird der Mixtopf zu voll, beides erst in der Schüssel unterheben.", en: "Add the drained beans and corn and heat through. If the bowl gets too full, fold both in afterwards in a serving bowl.", tm: { min: 5, temp: 100, reverse: true, speed: "spoon" } },
    ],
  },
  {
    slug: "tm-erbsen-risotto-haehnchen",
    name: { de: "Erbsen-Risotto mit Hähnchen aus dem Varoma", en: "Pea risotto with steamed chicken" },
    servings: 4,
    minutes: 35,
    thermomix: true,
    evaporatesG: 100,
    ingredients: [["11282", 80], ["04053", 10], ["20452", 250], ["06700", 850], ["11304", 300], ["01033", 40], ["01145", 10], ["05062", 500, 0.25]],
    steps: [
      { de: "Zwiebel in den Mixtopf geben und zerkleinern.", en: "Put the onion into the bowl and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Öl dazugeben und dünsten.", en: "Add the oil and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Risottoreis dazugeben und ohne Messbecher glasig dünsten.", en: "Add the risotto rice and sauté without the measuring cup until translucent.", tm: { min: 2, temp: 120, reverse: true, speed: 1 } },
      { de: "Brühe dazugeben. Hähnchenbrust in 1,5 cm große Würfel schneiden, in den Varoma-Behälter legen, Varoma aufsetzen und garen.", en: "Add the broth. Cut the chicken breast into 1.5 cm cubes, put them into the Varoma dish, put the Varoma on and cook.", tm: { min: 13, temp: "varoma", reverse: true, speed: 1 } },
      { de: "Varoma kurz abnehmen, Erbsen in den Mixtopf geben, Varoma wieder aufsetzen und fertig garen.", en: "Briefly take off the Varoma, add the peas to the bowl, put the Varoma back on and finish cooking.", tm: { min: 5, temp: "varoma", reverse: true, speed: 1 } },
      { de: "Prüfen, ob das Hähnchen innen durch ist (nicht mehr rosa). Parmesan und Butter unter das Risotto rühren, 2 Minuten ziehen lassen und mit dem Hähnchen servieren.", en: "Check that the chicken is cooked through (no longer pink). Stir parmesan and butter into the risotto, let it rest for 2 minutes and serve with the chicken." },
    ],
  },
  {
    slug: "tm-seelachs-kartoffeln-varoma",
    name: { de: "Seelachs mit Kartoffeln, Karotten & Schnittlauch-Dip", en: "Steamed pollock with potatoes, carrots & chive dip" },
    servings: 4,
    minutes: 35,
    thermomix: true,
    ingredients: [["11367", 800], ["11125", 400], ["15066", 600, 0.2], ["04582", 10], ["01117", 250], ["11156", 15], ["09152", 15], ["02047", 3]],
    steps: [
      { de: "Schnittlauch in feine Röllchen schneiden und mit Joghurt, Zitronensaft und einer Prise Salz verrühren.", en: "Cut the chives into fine rolls and stir with yoghurt, lemon juice and a pinch of salt." },
      { de: "1000 g Wasser in den Mixtopf füllen (wird später abgegossen). Geschälte Kartoffeln in 3 cm großen Stücken ins Garkörbchen geben und einhängen. Karottenscheiben in den Varoma-Behälter legen, Varoma aufsetzen und vorgaren.", en: "Pour 1000 g water into the bowl (drained later). Put peeled potatoes in 3 cm pieces into the simmering basket and insert it. Put carrot slices into the Varoma dish, put the Varoma on and pre-cook.", tm: { min: 15, temp: "varoma", speed: 1 } },
      { de: "Fisch leicht salzen, mit Öl beträufeln und auf angefeuchtetem Backpapier auf den Einlegeboden legen. Einlegeboden einsetzen und weitergaren.", en: "Salt the fish lightly, drizzle with oil and place it on moistened baking paper on the Varoma tray. Insert the tray and keep cooking.", tm: { min: 12, temp: "varoma", speed: 1 } },
      { de: "Der Fisch ist gar, wenn er sich leicht zerteilen lässt. Mit Kartoffeln, Karotten und dem Dip servieren.", en: "The fish is done when it flakes easily. Serve with potatoes, carrots and the dip." },
    ],
  },
  {
    slug: "tm-putengeschnetzeltes-champignons",
    name: { de: "Putengeschnetzeltes mit Champignons", en: "Turkey strips with mushrooms in a light sauce" },
    servings: 4,
    minutes: 30,
    thermomix: true,
    evaporatesG: 80,
    ingredients: [["11282", 100], ["04582", 15], ["11260", 400], ["20481", 15], ["06700", 200], ["05219", 600], ["01056", 150], ["02028", 3], ["11297", 10]],
    steps: [
      { de: "Zwiebel in den Mixtopf geben und zerkleinern.", en: "Put the onion into the bowl and chop.", tm: { sec: 5, speed: 5 } },
      { de: "Öl dazugeben und dünsten.", en: "Add the oil and sauté.", tm: { min: 3, temp: 120, speed: 1 } },
      { de: "Champignons in Scheiben dazugeben und ohne Messbecher dünsten.", en: "Add the sliced mushrooms and sauté without the measuring cup.", tm: { min: 5, temp: 120, reverse: true, speed: "spoon" } },
      { de: "Mehl darüberstäuben, Brühe und Putenbrust in feinen Streifen dazugeben und garen.", en: "Dust with the flour, add broth and the turkey breast in thin strips and cook.", tm: { min: 12, temp: 100, reverse: true, speed: "spoon" } },
      { de: "Saure Sahne und Paprikapulver dazugeben und unterrühren. Prüfen, ob die Pute innen durch ist.", en: "Add sour cream and paprika and stir in. Check that the turkey is cooked through.", tm: { min: 2, temp: 90, reverse: true, speed: "spoon" } },
      { de: "Mit gehackter Petersilie servieren. Dazu passen Reis oder Kartoffeln: extra eintragen.", en: "Serve with chopped parsley. Rice or potatoes go well with it: log them separately." },
    ],
  },
  {
    slug: "tm-apfel-zimt-porridge",
    name: { de: "Apfel-Zimt-Porridge mit Joghurt & Walnüssen", en: "Apple & cinnamon porridge with yoghurt & walnuts" },
    servings: 4,
    minutes: 15,
    thermomix: true,
    evaporatesG: 50,
    ingredients: [["12155", 40], ["09003", 300], ["08120", 200], ["01174", 700], ["14411", 200], ["02010", 3], ["01256", 300], ["19296", 20]],
    steps: [
      { de: "Walnüsse in den Mixtopf geben, grob hacken und umfüllen.", en: "Put the walnuts into the bowl, chop coarsely and set aside.", tm: { sec: 3, speed: 5 } },
      { de: "Apfel entkernen, vierteln, in den Mixtopf geben und zerkleinern.", en: "Core and quarter the apple, put it into the bowl and chop.", tm: { sec: 3, speed: 5 } },
      { de: "Haferflocken, Milch, Wasser und Zimt dazugeben und garen.", en: "Add oats, milk, water and cinnamon and cook.", tm: { min: 10, temp: 90, reverse: true, speed: 2 } },
      { de: "Auf Schüsseln verteilen, mit Joghurt, Walnüssen und etwas Honig servieren.", en: "Divide into bowls and serve with yoghurt, walnuts and a little honey." },
    ],
  },
  {
    slug: "tm-hummus",
    name: { de: "Hummus zum Dippen", en: "Hummus for dipping" },
    servings: 6,
    minutes: 10,
    thermomix: true,
    ingredients: [["12023", 40], ["16057", 500], ["09152", 40], ["11215", 5], ["04053", 20], ["14411", 80], ["02047", 4], ["02028", 1]],
    steps: [
      { de: "Sesam in den Mixtopf geben und fein mahlen, zwischendurch mit dem Spatel nach unten schieben.", en: "Put the sesame seeds into the bowl and grind finely, scraping down in between.", tm: { sec: 20, speed: 10 } },
      { de: "Abgetropfte Kichererbsen, Zitronensaft, Knoblauch, Öl, Wasser und Salz dazugeben und cremig pürieren. Ist er zu fest, noch etwas Wasser dazugeben.", en: "Add drained chickpeas, lemon juice, garlic, oil, water and salt and blend until creamy. If it is too thick, add a little more water.", tm: { min: 1, speed: 7 } },
      { de: "Mit Paprikapulver bestäuben. Dazu passen Karotten-, Gurken- und Paprikasticks (extra eintragen).", en: "Dust with paprika. Carrot, cucumber and pepper sticks go well with it (log them separately)." },
    ],
  },
];
