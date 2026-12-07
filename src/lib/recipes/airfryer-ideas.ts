/**
 * Airfryer recipe ideas ("Heißluftfritteuse"). Written by Visely, not copied
 * from any recipe site. Same rules as the other ideas (see catalog.ts): only
 * basic foods (USDA SR28), raw weights, and a typical water loss where the hot
 * air dries food out (meat and fish ~25 %, potatoes and vegetables 10–20 %).
 *
 * Times and temperatures are for a common basket airfryer; models differ a
 * little, so the steps say what "done" looks like.
 */
import type { IdeaDef } from "./catalog";

export const AIRFRYER_IDEAS: IdeaDef[] = [
  {
    slug: "airfryer-haehnchen-kartoffelspalten",
    name: { de: "Airfryer-Hähnchen mit Kartoffelspalten & Brokkoli", en: "Airfryer chicken with potato wedges & broccoli" },
    servings: 1,
    minutes: 30,
    airfryer: true,
    ingredients: [["05062", 180, 0.25], ["11352", 300, 0.15], ["11090", 150, 0.1], ["04053", 10], ["02028", 3], ["02047", 1]],
    steps: [
      { de: "Kartoffeln in Spalten schneiden, mit der Hälfte vom Öl, Paprikapulver und Salz mischen. Bei 200 °C 10 Minuten garen.", en: "Cut the potatoes into wedges, toss with half the oil, paprika and salt. Cook at 200 °C for 10 minutes." },
      { de: "Hähnchen mit dem restlichen Öl und Paprikapulver einreiben, mit dem Brokkoli in den Korb legen, noch 12–14 Minuten garen, bis das Hähnchen innen nicht mehr rosa ist.", en: "Rub the chicken with the rest of the oil and paprika, add it to the basket with the broccoli, cook 12–14 more minutes until the chicken is no longer pink inside." },
    ],
  },
  {
    slug: "airfryer-lachs-brokkoli-reis",
    name: { de: "Airfryer-Lachs mit Brokkoli, Reis & Sesam", en: "Airfryer salmon with broccoli, rice & sesame" },
    servings: 1,
    minutes: 15,
    airfryer: true,
    ingredients: [["15236", 130, 0.2], ["11090", 200, 0.1], ["20445", 150], ["04053", 5], ["09152", 15], ["12023", 5]],
    steps: [
      { de: "Brokkoli in Röschen mit dem Öl mischen, Lachs daneben in den Korb legen.", en: "Toss the broccoli florets with the oil, put the salmon next to it in the basket." },
      { de: "Bei 190 °C 9–11 Minuten garen. Mit Zitronensaft und Sesam über den Reis geben.", en: "Cook at 190 °C for 9–11 minutes. Serve over the rice with lemon juice and sesame." },
    ],
  },
  {
    slug: "airfryer-knusper-kichererbsen",
    name: { de: "Knusprige Paprika-Kichererbsen (Snack)", en: "Crispy paprika chickpeas (snack)" },
    servings: 2,
    minutes: 20,
    airfryer: true,
    ingredients: [["16057", 240, 0.25], ["04053", 8], ["02028", 3], ["02047", 1]],
    steps: [
      { de: "Gekochte Kichererbsen gut abtrocknen, mit Öl, Paprikapulver und Salz mischen.", en: "Pat the cooked chickpeas very dry, toss with oil, paprika and salt." },
      { de: "Bei 200 °C 14–16 Minuten rösten, zwischendurch zweimal schütteln. Abkühlen lassen, dann werden sie richtig knusprig.", en: "Roast at 200 °C for 14–16 minutes, shaking twice. Let them cool, that's when they turn really crunchy." },
    ],
  },
  {
    slug: "airfryer-tofu-bowl",
    name: { de: "Knusper-Tofu-Bowl mit Edamame & Naturreis", en: "Crispy tofu bowl with edamame & brown rice" },
    servings: 1,
    minutes: 25,
    airfryer: true,
    ingredients: [["16426", 200, 0.15], ["04582", 5], ["11211", 100], ["20037", 150], ["11124", 80], ["11205", 100], ["11216", 5], ["12023", 5]],
    steps: [
      { de: "Tofu gut ausdrücken, würfeln, mit Öl und geriebenem Ingwer mischen. Bei 200 °C 15 Minuten knusprig garen, einmal schütteln.", en: "Press the tofu well, dice it, toss with oil and grated ginger. Cook at 200 °C for 15 minutes until crisp, shaking once." },
      { de: "Edamame kurz kochen. Reis, Karotte und Gurke in eine Schüssel, Tofu und Edamame darauf, mit Sesam bestreuen.", en: "Briefly boil the edamame. Put rice, carrot and cucumber in a bowl, top with tofu and edamame, sprinkle with sesame." },
    ],
  },
  {
    slug: "airfryer-suesskartoffel-pommes-dip",
    name: { de: "Süßkartoffel-Pommes mit Hüttenkäse-Kräuter-Dip", en: "Sweet potato fries with cottage cheese herb dip" },
    servings: 1,
    minutes: 25,
    airfryer: true,
    ingredients: [["11507", 250, 0.2], ["04053", 8], ["02028", 2], ["01016", 200], ["11156", 5], ["11215", 3]],
    steps: [
      { de: "Süßkartoffel in Stifte schneiden, mit Öl und Paprikapulver mischen. Bei 200 °C 16–18 Minuten garen, zwei- bis dreimal schütteln.", en: "Cut the sweet potato into sticks, toss with oil and paprika. Cook at 200 °C for 16–18 minutes, shaking two or three times." },
      { de: "Hüttenkäse mit Schnittlauch und fein geriebenem Knoblauch verrühren und dazu servieren.", en: "Stir chives and finely grated garlic into the cottage cheese and serve alongside." },
    ],
  },
  {
    slug: "airfryer-putenspiesse-couscous",
    name: { de: "Putenspieße mit Paprika & Zucchini, Couscous und Joghurt", en: "Turkey skewers with pepper & courgette, couscous and yoghurt" },
    servings: 1,
    minutes: 25,
    airfryer: true,
    ingredients: [["05219", 180, 0.25], ["11821", 150, 0.1], ["11477", 200, 0.15], ["11282", 50, 0.1], ["04053", 10], ["02028", 2], ["20029", 150], ["01117", 100]],
    steps: [
      { de: "Pute, Paprika, Zucchini und Zwiebel würfeln, abwechselnd auf Spieße stecken, mit Öl und Paprikapulver bestreichen.", en: "Dice turkey, pepper, courgette and onion, thread onto skewers alternately, brush with oil and paprika." },
      { de: "Bei 200 °C 12–14 Minuten garen, nach der Hälfte wenden. Mit Couscous und Joghurt servieren.", en: "Cook at 200 °C for 12–14 minutes, turning halfway. Serve with couscous and yoghurt." },
    ],
  },
  {
    slug: "airfryer-blumenkohl-kichererbsen",
    name: { de: "Kurkuma-Blumenkohl mit Kichererbsen, Feta & Joghurt", en: "Turmeric cauliflower with chickpeas, feta & yoghurt" },
    servings: 1,
    minutes: 25,
    airfryer: true,
    ingredients: [["11135", 300, 0.15], ["16057", 150, 0.1], ["04053", 10], ["02043", 2], ["01256", 150], ["11215", 3], ["01019", 30]],
    steps: [
      { de: "Blumenkohl in kleine Röschen teilen, mit Kichererbsen, Öl und Kurkuma mischen. Bei 190 °C 15–18 Minuten garen, bis die Ränder braun sind.", en: "Break the cauliflower into small florets, toss with chickpeas, oil and turmeric. Cook at 190 °C for 15–18 minutes until the edges brown." },
      { de: "Joghurt mit geriebenem Knoblauch verrühren, Gemüse darauf geben und Feta darüber bröseln.", en: "Stir grated garlic into the yoghurt, spoon the vegetables on top and crumble the feta over." },
    ],
  },
  {
    slug: "airfryer-eier-muffins",
    name: { de: "Eier-Muffins mit Spinat, Paprika & Feta", en: "Egg muffins with spinach, pepper & feta" },
    servings: 2,
    minutes: 20,
    airfryer: true,
    ingredients: [["01123", 240, 0.1], ["01124", 100, 0.1], ["11457", 60], ["11821", 80], ["01019", 40]],
    steps: [
      { de: "Eier und Eiklar verquirlen, Spinat hacken, Paprika würfeln, alles mit dem Feta mischen und in 6 Silikon-Muffinförmchen füllen.", en: "Whisk eggs and egg whites, chop the spinach, dice the pepper, mix everything with the feta and fill 6 silicone muffin cups." },
      { de: "Bei 160 °C 12–14 Minuten garen, bis die Mitte fest ist. Halten sich 3 Tage im Kühlschrank.", en: "Cook at 160 °C for 12–14 minutes until the centre is set. They keep 3 days in the fridge." },
    ],
  },
  {
    slug: "airfryer-hackbaellchen-tomate",
    name: { de: "Hackbällchen aus dem Airfryer mit Tomatensauce & Vollkornnudeln", en: "Airfryer meatballs with tomato sauce & wholewheat pasta" },
    servings: 2,
    minutes: 30,
    airfryer: true,
    ingredients: [["23557", 250, 0.25], ["08120", 30], ["01123", 60], ["11282", 50], ["11547", 300], ["02044", 5], ["20125", 300]],
    steps: [
      { de: "Hack, Haferflocken, Ei und fein gewürfelte Zwiebel verkneten, zu etwa 12 Bällchen formen.", en: "Knead mince, oats, egg and finely diced onion, shape into about 12 balls." },
      { de: "Bei 190 °C 10–12 Minuten garen. Passierte Tomaten erhitzen, Bällchen und Basilikum dazu, mit den Nudeln servieren.", en: "Cook at 190 °C for 10–12 minutes. Heat the passata, add the meatballs and basil, serve with the pasta." },
    ],
  },
  {
    slug: "airfryer-zimtapfel-joghurt",
    name: { de: "Zimtäpfel mit Hafer-Walnuss-Crunch & Joghurt", en: "Cinnamon apples with oat-walnut crunch & yoghurt" },
    servings: 1,
    minutes: 15,
    airfryer: true,
    ingredients: [["09003", 200, 0.2], ["02010", 2], ["08120", 20], ["12155", 10], ["19296", 5], ["01256", 150]],
    steps: [
      { de: "Apfel in Spalten schneiden, mit Zimt bestreuen. Haferflocken, gehackte Walnüsse und Honig mischen und darüber geben.", en: "Slice the apple, sprinkle with cinnamon. Mix oats, chopped walnuts and honey and scatter on top." },
      { de: "In einer kleinen ofenfesten Form bei 180 °C 8–10 Minuten backen. Warm auf den Joghurt geben.", en: "Bake in a small ovenproof dish at 180 °C for 8–10 minutes. Spoon warm over the yoghurt." },
    ],
  },
];
