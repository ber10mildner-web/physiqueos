/**
 * Articles for the "Entdecken" area: longer reads behind the short
 * "Wissen des Tages" lessons. Written by hand for Visely, no AI at runtime,
 * nothing copied from other sites.
 *
 * Rules (same as lessons.ts): broadly agreed sport-science facts, said as rules
 * of thumb, no promises about health or cures, nothing that replaces a doctor.
 * No real athletes or brands: themes like "how hybrid athletes eat" instead.
 *
 * `lessons` lists the lesson ids whose "Mehr erfahren" opens this article; a
 * lesson belongs to at most one article (tested).
 */
import type { LessonTopic } from "./lessons";

export interface ArticleText {
  title: string;
  teaser: string;
  sections: { h?: string; p: string[] }[];
}

export interface Article {
  slug: string;
  topic: LessonTopic;
  minutes: number;
  /** Lesson ids that link here. */
  lessons: string[];
  /** Recipe filter that fits the article (a filter key of the recipes page). */
  recipeFilter?: string;
  de: ArticleText;
  en: ArticleText;
}

export const ARTICLES: Article[] = [
  {
    slug: "eiweiss",
    topic: "nutrition",
    minutes: 4,
    lessons: ["protein-amount", "protein-cut", "protein-spread", "post-workout"],
    recipeFilter: "protein",
    de: {
      title: "Eiweiß: wie viel, wann und woher",
      teaser: "Die wichtigste Zahl für Muskeln, und warum der Zeitpunkt weniger zählt als gedacht.",
      sections: [
        {
          p: [
            "Eiweiß (Protein) liefert die Bausteine für Muskeln. Wer trainiert und Muskeln aufbauen oder halten will, braucht mehr als die 0,8 g pro kg Körpergewicht, die für Nicht-Sportler empfohlen werden.",
          ],
        },
        {
          h: "Wie viel?",
          p: [
            "Für Muskelaufbau reichen den meisten etwa 1,6 g pro kg Körpergewicht am Tag. Bei 75 kg sind das rund 120 g. Mehr schadet gesunden Menschen nicht, bringt laut Studien für die Muskeln aber kaum zusätzlich etwas.",
            "In der Diät lohnt sich das obere Ende, etwa 1,8 bis 2,2 g pro kg. Im Defizit holt sich der Körper Energie sonst auch aus Muskeln, und Eiweiß macht satter als Fett oder Kohlenhydrate.",
          ],
        },
        {
          h: "Wann?",
          p: [
            "Das „anabole Fenster“ direkt nach dem Training ist viel größer als lange gedacht. Was zählt, ist die Menge über den ganzen Tag. Praktisch ist es, sie auf 3 bis 5 Mahlzeiten mit je etwa 25 bis 40 g zu verteilen.",
            "Eine eiweißreiche Mahlzeit ein paar Stunden vor oder nach dem Training reicht völlig. Ein Shake direkt nach dem letzten Satz ist bequem, aber kein Muss.",
          ],
        },
        {
          h: "Woher?",
          p: [
            "Gute Quellen sind Magerquark, Skyr, Hüttenkäse, Eier, Hähnchen, Pute, Fisch, Tofu, Tempeh, Linsen und Bohnen. Tierische Quellen haben pro Kalorie meist mehr Eiweiß, pflanzliche bringen dafür Ballaststoffe mit.",
            "Wer pflanzlich isst, kombiniert am besten Hülsenfrüchte mit Getreide über den Tag. Die Menge sollte dann eher etwas höher liegen.",
          ],
        },
        {
          h: "So hilft dir Visely",
          p: ["Visely zeigt dein Eiweiß pro Mahlzeit. Unter Entdecken findest du mit dem Filter „Viel Protein“ Rezepte, die das Ziel leichter machen."],
        },
      ],
    },
    en: {
      title: "Protein: how much, when and from where",
      teaser: "The most important number for muscle, and why timing matters less than you think.",
      sections: [
        {
          p: [
            "Protein provides the building blocks for muscle. If you train and want to build or keep muscle, you need more than the 0.8 g per kg of body weight recommended for non-athletes.",
          ],
        },
        {
          h: "How much?",
          p: [
            "For building muscle, about 1.6 g per kg of body weight a day is enough for most people. At 75 kg that's roughly 120 g. More doesn't harm healthy people, but studies show little extra muscle from it.",
            "In a diet the upper end pays off, around 1.8 to 2.2 g per kg. In a deficit your body also takes energy from muscle, and protein keeps you fuller than fat or carbs.",
          ],
        },
        {
          h: "When?",
          p: [
            "The \"anabolic window\" right after training is much wider than long believed. What counts is the amount over the whole day. A practical way is 3 to 5 meals with about 25 to 40 g each.",
            "A protein-rich meal a few hours before or after training is plenty. A shake right after the last set is convenient, not required.",
          ],
        },
        {
          h: "From where?",
          p: [
            "Good sources are quark, skyr, cottage cheese, eggs, chicken, turkey, fish, tofu, tempeh, lentils and beans. Animal sources usually have more protein per calorie, plant sources bring fibre with them.",
            "If you eat plant-based, combine legumes with grains over the day, and aim a little higher.",
          ],
        },
        {
          h: "How Visely helps",
          p: ["Visely shows your protein per meal. Under Discover, the \"High protein\" filter finds recipes that make the target easier."],
        },
      ],
    },
  },
  {
    slug: "satt-im-defizit",
    topic: "nutrition",
    minutes: 4,
    lessons: ["fiber", "fiber-slow", "satiety", "energy-density", "veg-fruit"],
    recipeFilter: "fiber",
    de: {
      title: "Satt bleiben im Defizit: Ballaststoffe & Volumen",
      teaser: "Weniger Kalorien heißt nicht kleinere Teller. So wird eine Diät deutlich leichter.",
      sections: [
        {
          p: ["Hunger ist der häufigste Grund, warum Diäten scheitern. Gute Nachricht: Wie satt du wirst, hängt weniger von den Kalorien ab als vom Volumen, vom Eiweiß und von den Ballaststoffen."],
        },
        {
          h: "Energiedichte",
          p: [
            "Energiedichte heißt: Kalorien pro Gramm. Gemüse, Obst, Kartoffeln, Suppen und magere Eiweißquellen haben wenig, Nüsse, Öl, Schokolade und Gebäck sehr viel. 500 kcal Gemüse und Kartoffeln füllen einen großen Teller, 500 kcal Nüsse eine Handvoll.",
            "Ein einfacher Trick: Jede Hauptmahlzeit zur Hälfte mit Gemüse oder Salat füllen. Öl zum Braten abwiegen, ein Esslöffel hat schon rund 120 kcal.",
          ],
        },
        {
          h: "Ballaststoffe",
          p: [
            "Empfohlen sind mindestens 30 g am Tag, die meisten Menschen schaffen etwa die Hälfte. Ballaststoffe quellen im Magen, verlangsamen die Verdauung und füttern die Darmbakterien.",
            "Gute Quellen sind Hülsenfrüchte, Haferflocken, Vollkorn, Gemüse, Beeren, Leinsamen und Chiasamen. Steiger die Menge über ein bis zwei Wochen und trink genug dazu, sonst gibt es Blähungen.",
          ],
        },
        {
          h: "Bunt essen",
          p: ["Fünf Portionen Obst und Gemüse am Tag (etwa drei Gemüse, zwei Obst) liefern Vitamine, Mineralstoffe und Ballaststoffe gleichzeitig. Tiefkühlgemüse zählt genauso und ist oft nährstoffreicher als lange gelagerte Ware."],
        },
        {
          h: "So hilft dir Visely",
          p: ["Visely zählt deine Ballaststoffe mit, viele Tracker können das nicht. Der Filter „Ballaststoffe“ unter Entdecken zeigt Rezepte mit viel davon."],
        },
      ],
    },
    en: {
      title: "Staying full in a deficit: fibre & volume",
      teaser: "Fewer calories doesn't mean smaller plates. This makes a diet much easier.",
      sections: [
        {
          p: ["Hunger is the most common reason diets fail. Good news: how full you get depends less on calories than on volume, protein and fibre."],
        },
        {
          h: "Energy density",
          p: [
            "Energy density means calories per gram. Vegetables, fruit, potatoes, soups and lean protein have little, nuts, oil, chocolate and pastries a lot. 500 kcal of vegetables and potatoes fill a big plate, 500 kcal of nuts a handful.",
            "A simple trick: fill half of every main meal with vegetables or salad. Weigh your cooking oil, one tablespoon already has about 120 kcal.",
          ],
        },
        {
          h: "Fibre",
          p: [
            "At least 30 g a day is recommended, most people manage about half. Fibre swells in the stomach, slows digestion and feeds gut bacteria.",
            "Good sources are legumes, oats, whole grains, vegetables, berries, flaxseed and chia. Increase it over one to two weeks and drink enough, or you'll get bloated.",
          ],
        },
        {
          h: "Eat colourful",
          p: ["Five portions of fruit and vegetables a day (about three veg, two fruit) bring vitamins, minerals and fibre at once. Frozen vegetables count just as much and are often richer in nutrients than produce stored for a long time."],
        },
        {
          h: "How Visely helps",
          p: ["Visely tracks your fibre, which many trackers can't. The \"Fibre\" filter under Discover shows recipes with plenty of it."],
        },
      ],
    },
  },
  {
    slug: "fett-verlieren-muskeln-halten",
    topic: "nutrition",
    minutes: 5,
    lessons: ["deficit-pace", "recomp", "surplus", "strength-cut", "weight-fluctuation"],
    recipeFilter: "goal",
    de: {
      title: "Fett verlieren, Muskeln halten",
      teaser: "Das richtige Tempo, warum Krafttraining in der Diät Pflicht ist, und wie du die Waage liest.",
      sections: [
        {
          h: "Das Tempo",
          p: [
            "Etwa 0,5 bis 1 % deines Körpergewichts pro Woche ist ein guter Bereich. Schneller geht, kostet aber eher Muskeln, Kraft und Laune. Je schlanker du schon bist, desto eher das untere Ende.",
            "Grob entspricht ein Defizit von rund 500 kcal am Tag etwa einem halben Kilo Fett pro Woche. Das ist ein Richtwert, der Körper passt sich mit der Zeit etwas an.",
          ],
        },
        {
          h: "Krafttraining bleibt",
          p: [
            "Im Defizit ist Krafttraining das Signal an den Körper, die Muskeln zu behalten. Trainier weiter schwer, die Gewichte dürfen bleiben, auch wenn das Volumen etwas sinkt. Wenn du deine Kraft hältst, ist die Diät auf einem guten Weg.",
          ],
        },
        {
          h: "Recomp: gleichzeitig ab- und aufbauen",
          p: [
            "Fett verlieren und gleichzeitig Muskeln aufbauen klappt vor allem bei Einsteigern, nach einer Pause oder mit mehr Körperfett. Dafür reicht etwa die Erhaltungskalorienmenge, viel Eiweiß und gutes Training. Die Waage bewegt sich dabei kaum, der Bauchumfang schon.",
            "Wer gezielt aufbauen will, braucht nur einen kleinen Überschuss von etwa 200 bis 300 kcal. Mehr landet vor allem als Fett.",
          ],
        },
        {
          h: "Die Waage richtig lesen",
          p: [
            "Das Gewicht schwankt von Tag zu Tag um 1 bis 2 kg: Salz, Kohlenhydrate, Darminhalt, Zyklus und Training halten mal mehr, mal weniger Wasser. Ein einzelner Wert sagt fast nichts.",
            "Wieg dich morgens nach der Toilette und schau auf den 7-Tage-Schnitt. Miss zusätzlich alle ein bis zwei Wochen den Bauchumfang, er zeigt Fettverlust oft früher.",
          ],
        },
        {
          h: "So hilft dir Visely",
          p: ["Visely rechnet den 7-Tage-Schnitt und vergleicht dein Tempo mit deinem Ziel. Der Filter „Passt zu deinem Ziel“ zeigt Rezepte, die in dein Tagesbudget passen."],
        },
      ],
    },
    en: {
      title: "Lose fat, keep muscle",
      teaser: "The right pace, why strength training is a must in a diet, and how to read the scale.",
      sections: [
        {
          h: "The pace",
          p: [
            "About 0.5 to 1 % of your body weight per week is a good range. Faster works but tends to cost muscle, strength and mood. The leaner you already are, the closer to the lower end.",
            "Roughly, a deficit of about 500 kcal a day equals about half a kilo of fat per week. That's a guide, the body adapts a little over time.",
          ],
        },
        {
          h: "Strength training stays",
          p: ["In a deficit, strength training is the signal for your body to keep its muscle. Keep training heavy, the weights may stay even if volume drops a bit. If your strength holds, the diet is on track."],
        },
        {
          h: "Recomp: lose and build at once",
          p: [
            "Losing fat while building muscle mainly works for beginners, after a break or with more body fat. Maintenance calories, plenty of protein and good training are enough. The scale barely moves, your waist does.",
            "If you want to build on purpose, a small surplus of about 200 to 300 kcal is enough. More mostly ends up as fat.",
          ],
        },
        {
          h: "Reading the scale",
          p: [
            "Weight swings 1 to 2 kg from day to day: salt, carbs, gut content, cycle and training hold more or less water. A single reading says almost nothing.",
            "Weigh yourself in the morning after the toilet and look at the 7-day average. Also measure your waist every one or two weeks, it often shows fat loss earlier.",
          ],
        },
        {
          h: "How Visely helps",
          p: ["Visely computes the 7-day average and compares your pace with your goal. The \"Fits your goal\" filter shows recipes that fit your daily budget."],
        },
      ],
    },
  },
  {
    slug: "alltag-und-ausnahmen",
    topic: "nutrition",
    minutes: 4,
    lessons: ["liquid-calories", "eighty-twenty-food", "labels", "alcohol", "weekend", "neat", "carbs-ok"],
    de: {
      title: "Alltag, Wochenende und Ausnahmen",
      teaser: "Warum kein Lebensmittel verboten ist, wo Kalorien sich verstecken und was Schritte bringen.",
      sections: [
        {
          h: "Die 80/20-Regel",
          p: [
            "Wenn etwa 80 % deiner Kalorien aus wenig verarbeiteten Lebensmitteln kommen, ist für den Rest Platz für Pizza, Kuchen oder ein Eis. Wer sich alles verbietet, hält meist nicht lange durch.",
            "Auch Kohlenhydrate sind kein Feind. Abnehmen klappt mit viel oder wenig Kohlenhydraten, wenn die Kalorien stimmen. Für hartes Training sind sie sogar der beste Treibstoff.",
          ],
        },
        {
          h: "Versteckte Kalorien",
          p: [
            "Säfte, Softdrinks, Latte macchiato und Smoothies machen kaum satt, bringen aber schnell 200 bis 400 kcal. Wasser, Tee, Kaffee schwarz oder Light-Getränke sind die einfachste Stellschraube.",
            "Alkohol hat 7 kcal pro Gramm, bremst die Regeneration und den Schlaf und macht abends hungrig. Ein Glas ab und zu ist kein Drama, regelmäßig mehrere schon.",
          ],
        },
        {
          h: "Das Wochenende zählt mit",
          p: ["Fünf Tage mit 500 kcal Defizit und zwei Tage mit je 1.250 kcal Überschuss ergeben null. Plan das Wochenende ein, statt es zu ignorieren: etwas mehr Budget am Samstag, dafür unter der Woche ein bisschen weniger."],
        },
        {
          h: "Etiketten lesen",
          p: ["Schau auf die Werte pro 100 g, nicht auf die Portionsangabe, die oft unrealistisch klein ist. Zucker steht auch als Glukosesirup, Dextrose oder Maltodextrin in der Zutatenliste. Die Reihenfolge der Zutaten zeigt, wovon am meisten drin ist."],
        },
        {
          h: "Bewegung im Alltag",
          p: ["Alltagsbewegung (Schritte, Treppen, Stehen) verbraucht oft mehr als das Training selbst und sinkt in der Diät unbewusst. 8.000 bis 10.000 Schritte am Tag sind ein gutes Ziel, auch an Ruhetagen."],
        },
      ],
    },
    en: {
      title: "Everyday life, weekends and treats",
      teaser: "Why no food is forbidden, where calories hide and what steps do for you.",
      sections: [
        {
          h: "The 80/20 rule",
          p: [
            "If about 80 % of your calories come from minimally processed foods, the rest leaves room for pizza, cake or ice cream. People who forbid themselves everything rarely last.",
            "Carbs aren't the enemy either. Fat loss works with lots or few carbs as long as the calories fit. For hard training they're actually the best fuel.",
          ],
        },
        {
          h: "Hidden calories",
          p: [
            "Juice, soft drinks, lattes and smoothies barely fill you up but quickly add 200 to 400 kcal. Water, tea, black coffee or diet drinks are the easiest lever.",
            "Alcohol has 7 kcal per gram, slows recovery and sleep and makes you hungry at night. A glass now and then is fine, several regularly is not.",
          ],
        },
        {
          h: "The weekend counts",
          p: ["Five days at a 500 kcal deficit and two days at 1,250 kcal over each add up to zero. Plan the weekend in instead of ignoring it: a bit more budget on Saturday, a bit less during the week."],
        },
        {
          h: "Reading labels",
          p: ["Look at the values per 100 g, not the serving size, which is often unrealistically small. Sugar also hides as glucose syrup, dextrose or maltodextrin. The order of ingredients shows what there's most of."],
        },
        {
          h: "Moving in daily life",
          p: ["Everyday movement (steps, stairs, standing) often burns more than training itself and drops unnoticed in a diet. 8,000 to 10,000 steps a day is a good target, rest days included."],
        },
      ],
    },
  },
  {
    slug: "vitamine-mineralstoffe",
    topic: "nutrition",
    minutes: 4,
    lessons: ["vitamin-d", "b12", "iron", "omega3"],
    recipeFilter: "iron",
    de: {
      title: "Nährstoffe, die oft fehlen",
      teaser: "Vitamin D, B12, Eisen und Omega-3: bei wem es eng wird und wie du gegensteuerst.",
      sections: [
        {
          p: ["Die meisten Vitamine und Mineralstoffe kommen bei abwechslungsreichem Essen von allein zusammen. Ein paar werden in Deutschland aber häufig knapp, besonders bei Sportlern, in der Diät oder bei pflanzlicher Ernährung."],
        },
        {
          h: "Vitamin D",
          p: ["Der Körper bildet Vitamin D vor allem mit Sonne auf der Haut. Zwischen Oktober und März reicht die Sonne in Deutschland dafür kaum. Fetter Fisch und Eier liefern etwas. Ob du ein Präparat brauchst, klärt am besten ein Bluttest beim Arzt."],
        },
        {
          h: "Vitamin B12",
          p: ["B12 steckt fast nur in tierischen Lebensmitteln. Wer vegan isst, sollte es ergänzen, das ist unter Fachleuten unstrittig. Auch bei vegetarischer Ernährung lohnt ein Blick darauf."],
        },
        {
          h: "Eisen",
          p: [
            "Ausdauersportler verlieren mehr Eisen, Frauen durch die Periode zusätzlich. Müdigkeit und schlechtere Leistung können ein Hinweis sein, ein Bluttest bringt Klarheit. Eisen bitte nicht auf Verdacht hoch dosieren.",
            "Eisen aus Fleisch nimmt der Körper besser auf als aus Pflanzen. Pflanzliches Eisen (Linsen, Haferflocken, Kürbiskerne) wird besser verwertet mit Vitamin C dazu, etwa Paprika oder Zitrone, und ohne Kaffee oder Tee direkt zum Essen.",
          ],
        },
        {
          h: "Omega-3",
          p: ["Ein bis zwei Portionen fetter Fisch pro Woche (Lachs, Makrele, Hering) decken die langkettigen Omega-3-Fettsäuren gut ab. Leinsamen, Walnüsse und Chiasamen liefern eine Vorstufe, die der Körper nur zum kleinen Teil umwandelt."],
        },
        {
          h: "So hilft dir Visely",
          p: ["Visely zeigt dir, welche Nährstoffe in den letzten 7 Tagen knapp waren. Der Filter „Passt zu deinen Lücken“ sucht Rezepte, die genau das ausgleichen."],
        },
      ],
    },
    en: {
      title: "Nutrients that often fall short",
      teaser: "Vitamin D, B12, iron and omega-3: who's at risk and how to fix it.",
      sections: [
        {
          p: ["With a varied diet, most vitamins and minerals come together on their own. A few often run low, though, especially for athletes, during a diet or on a plant-based diet."],
        },
        {
          h: "Vitamin D",
          p: ["Your body makes vitamin D mostly from sun on the skin. In northern countries the winter sun is barely strong enough. Oily fish and eggs give some. Whether you need a supplement is best checked with a blood test from your doctor."],
        },
        {
          h: "Vitamin B12",
          p: ["B12 is found almost only in animal foods. If you eat vegan you should supplement it, experts agree on that. Vegetarians should keep an eye on it too."],
        },
        {
          h: "Iron",
          p: [
            "Endurance athletes lose more iron, women additionally through their period. Tiredness and worse performance can be a sign, a blood test brings clarity. Don't take high doses on a hunch.",
            "The body absorbs iron from meat better than from plants. Plant iron (lentils, oats, pumpkin seeds) is absorbed better with vitamin C, such as bell pepper or lemon, and without coffee or tea right with the meal.",
          ],
        },
        {
          h: "Omega-3",
          p: ["One or two portions of oily fish a week (salmon, mackerel, herring) cover the long-chain omega-3 fats well. Flaxseed, walnuts and chia provide a precursor the body converts only in small part."],
        },
        {
          h: "How Visely helps",
          p: ["Visely shows which nutrients ran low in the last 7 days. The \"Fits your gaps\" filter finds recipes that make up for exactly that."],
        },
      ],
    },
  },
  {
    slug: "essen-rund-ums-training",
    topic: "nutrition",
    minutes: 4,
    lessons: ["pre-workout-meal", "hydration", "fueling", "carb-loading", "train-gut", "game-day"],
    de: {
      title: "Essen rund ums Training und am Wettkampftag",
      teaser: "Was vor, während und nach dem Sport hilft, vom Krafttraining bis zum Halbmarathon.",
      sections: [
        {
          h: "Vorher",
          p: [
            "Eine normale Mahlzeit 2 bis 3 Stunden vorher, mit Kohlenhydraten und etwas Eiweiß, reicht für fast jedes Training. Wenig Fett und Ballaststoffe kurz vorher, das liegt sonst schwer im Magen.",
            "Wenn es knapp wird, tut es 30 bis 60 Minuten vorher auch eine Banane oder ein Toast mit Honig.",
          ],
        },
        {
          h: "Währenddessen",
          p: [
            "Unter etwa 75 Minuten brauchst du meist nur Wasser. Bei längeren Ausdauereinheiten helfen 30 bis 60 g Kohlenhydrate pro Stunde (Gels, Banane, Riegel, Sportgetränk), bei sehr langen Einheiten und mit Übung auch mehr.",
            "Der Magen lässt sich trainieren: Probier die Verpflegung in langen Trainingseinheiten aus, nie zum ersten Mal im Wettkampf.",
          ],
        },
        {
          h: "Trinken",
          p: ["Ein guter Anhaltspunkt ist heller Urin. Bei langen, schweißtreibenden Einheiten zählt auch Salz, etwa über ein Sportgetränk. Nach dem Training ungefähr das 1,5-Fache von dem trinken, was du verloren hast."],
        },
        {
          h: "Vor dem Wettkampf",
          p: [
            "Carb-Loading lohnt sich bei Belastungen über etwa 90 Minuten: 1 bis 2 Tage vorher deutlich mehr Kohlenhydrate (etwa 8 bis 10 g pro kg) und dafür weniger Fett und Ballaststoffe. Für einen 10-km-Lauf reicht eine normale kohlenhydratreiche Mahlzeit am Vorabend.",
            "Am Spieltag im Teamsport: 3 bis 4 Stunden vorher die Hauptmahlzeit, danach nur noch Kleinigkeiten. In der Halbzeit helfen schnelle Kohlenhydrate wie Banane oder Saftschorle.",
          ],
        },
      ],
    },
    en: {
      title: "Eating around training and on race day",
      teaser: "What helps before, during and after sport, from lifting to a half marathon.",
      sections: [
        {
          h: "Before",
          p: [
            "A normal meal 2 to 3 hours before, with carbs and some protein, works for almost any session. Keep fat and fibre low right before, or it sits heavy.",
            "If time is short, a banana or toast with honey 30 to 60 minutes before also works.",
          ],
        },
        {
          h: "During",
          p: [
            "Under about 75 minutes you usually only need water. For longer endurance sessions 30 to 60 g of carbs per hour help (gels, banana, bars, sports drink), for very long ones and with practice even more.",
            "Your gut can be trained: try your fuelling in long training sessions, never for the first time in a race.",
          ],
        },
        {
          h: "Drinking",
          p: ["Pale urine is a good guide. In long, sweaty sessions salt counts too, for example via a sports drink. After training drink about 1.5 times what you lost."],
        },
        {
          h: "Before a race",
          p: [
            "Carb loading pays off for efforts over about 90 minutes: 1 to 2 days before eat clearly more carbs (about 8 to 10 g per kg) and less fat and fibre. For a 10 km run a normal carb-rich dinner the night before is enough.",
            "On match day in team sports: main meal 3 to 4 hours before, then only small snacks. At half time fast carbs like a banana or diluted juice help.",
          ],
        },
      ],
    },
  },
  {
    slug: "supplemente",
    topic: "nutrition",
    minutes: 3,
    lessons: ["creatine", "caffeine"],
    de: {
      title: "Welche Supplemente sich lohnen",
      teaser: "Die meisten Pulver und Pillen kannst du dir sparen. Zwei sind gut belegt.",
      sections: [
        {
          p: ["Supplemente ersetzen kein gutes Essen und keinen Schlaf. Für die allermeisten Produkte gibt es kaum gute Belege. Zwei Ausnahmen sind seit Jahren gut untersucht."],
        },
        {
          h: "Kreatin",
          p: [
            "3 bis 5 g Kreatin-Monohydrat am Tag, jeden Tag, egal wann. Es hilft bei kurzen, harten Belastungen wie Krafttraining und Sprints und ist eines der am besten untersuchten Supplemente. Eine Ladephase braucht es nicht.",
            "Am Anfang steigt das Gewicht oft um 1 bis 2 kg, das ist Wasser in den Muskeln, kein Fett. Wer eine Nierenerkrankung hat, spricht vorher mit dem Arzt.",
          ],
        },
        {
          h: "Koffein",
          p: ["Etwa 3 mg pro kg Körpergewicht, 30 bis 60 Minuten vor dem Training, können die Leistung spürbar verbessern. Das sind bei 75 kg etwa zwei Tassen Kaffee. Nach dem frühen Nachmittag lieber weglassen, Koffein wirkt viele Stunden nach und verschlechtert den Schlaf."],
        },
        {
          h: "Und der Rest?",
          p: ["Eiweißpulver ist einfach Essen in praktischer Form, kein Muss. Vitamin D, B12 oder Eisen sind sinnvoll, wenn ein Mangel besteht oder die Ernährung es nahelegt (siehe „Nährstoffe, die oft fehlen“). Bei Fatburnern, Testo-Boostern und Detox-Produkten: Geld sparen."],
        },
      ],
    },
    en: {
      title: "Which supplements are worth it",
      teaser: "You can skip most powders and pills. Two are well backed.",
      sections: [
        {
          p: ["Supplements don't replace good food or sleep. For most products there's little good evidence. Two exceptions have been studied well for years."],
        },
        {
          h: "Creatine",
          p: [
            "3 to 5 g of creatine monohydrate a day, every day, any time. It helps short, hard efforts like lifting and sprints and is one of the best-studied supplements. No loading phase needed.",
            "Weight often goes up 1 to 2 kg at first, that's water in the muscles, not fat. If you have kidney disease, talk to your doctor first.",
          ],
        },
        {
          h: "Caffeine",
          p: ["About 3 mg per kg of body weight, 30 to 60 minutes before training, can noticeably improve performance. At 75 kg that's about two cups of coffee. Skip it after early afternoon, caffeine lasts many hours and worsens sleep."],
        },
        {
          h: "And the rest?",
          p: ["Protein powder is just food in a handy form, not a must. Vitamin D, B12 or iron make sense if you're low or your diet suggests it (see \"Nutrients that often fall short\"). Fat burners, test boosters and detox products: save your money."],
        },
      ],
    },
  },
  {
    slug: "so-essen-hybrid-athleten",
    topic: "nutrition",
    minutes: 4,
    lessons: ["interference", "strength-for-endurance"],
    de: {
      title: "So essen Hybrid-Athleten",
      teaser: "Laufen und Heben in einer Woche: mehr Kohlenhydrate, klug verteilte Einheiten und genug Eiweiß.",
      sections: [
        {
          p: ["Hybrid-Athleten trainieren Kraft und Ausdauer gleichzeitig, also zum Beispiel Langhantel und Halbmarathon oder Fitness-Wettkämpfe mit Laufen und Stationen. Das kostet viel Energie, und genau da machen die meisten Fehler."],
        },
        {
          h: "Genug essen",
          p: [
            "Wer viel läuft und hebt, verbraucht schnell 500 bis 1.000 kcal am Tag mehr. Zu wenig zu essen zeigt sich zuerst an schlechtem Schlaf, schweren Beinen und stagnierender Kraft. Ein starkes Defizit verträgt sich schlecht mit hohem Trainingsumfang.",
            "Kohlenhydrate sind der Treibstoff für beides: an harten oder langen Tagen etwa 5 bis 7 g pro kg, an lockeren Tagen weniger. Eiweiß bleibt bei etwa 1,6 bis 2 g pro kg.",
          ],
        },
        {
          h: "Einheiten verteilen",
          p: [
            "Kraft und Ausdauer stören sich weniger als gedacht, vor allem wenn das meiste Ausdauertraining locker ist. Am besten mindestens 6 Stunden Abstand zwischen harter Kraft- und harter Ausdauereinheit, oder an verschiedenen Tagen.",
            "Wer an einem Tag beides macht, legt das vorn hin, was gerade wichtiger ist. Beine schwer und Intervalle am selben Tag sind die schwierigste Kombination.",
          ],
        },
        {
          h: "Typischer Tag",
          p: ["Frühstück mit Haferflocken, Skyr und Obst, mittags eine große Bowl mit Reis, Eiweiß und Gemüse, nach dem Abendtraining Nudeln mit Hackbällchen oder Linsen-Bolognese. Dazwischen Banane, Brot oder ein Shake. Klingt unspektakulär, und genau das ist der Punkt."],
        },
        {
          h: "So hilft dir Visely",
          p: ["Mit der Sportart „Hybrid“ passt Visely Tipps und Wochenplan daran an. In Entdecken findest du Rezepte mit viel Eiweiß und Kohlenhydraten für harte Tage."],
        },
      ],
    },
    en: {
      title: "How hybrid athletes eat",
      teaser: "Running and lifting in one week: more carbs, well-spaced sessions and enough protein.",
      sections: [
        {
          p: ["Hybrid athletes train strength and endurance at the same time, for example barbell and half marathon, or fitness races with running and stations. That burns a lot of energy, and that's exactly where most people go wrong."],
        },
        {
          h: "Eat enough",
          p: [
            "Lots of running and lifting quickly adds 500 to 1,000 kcal a day. Eating too little first shows as poor sleep, heavy legs and stalling strength. A big deficit doesn't go well with high training volume.",
            "Carbs fuel both: on hard or long days about 5 to 7 g per kg, less on easy days. Protein stays at about 1.6 to 2 g per kg.",
          ],
        },
        {
          h: "Space your sessions",
          p: [
            "Strength and endurance interfere less than thought, especially if most endurance work is easy. Ideally leave at least 6 hours between hard lifting and hard endurance, or use different days.",
            "If you do both on one day, put first what matters more right now. Heavy legs and intervals on the same day is the hardest combination.",
          ],
        },
        {
          h: "A typical day",
          p: ["Breakfast with oats, skyr and fruit, a big bowl with rice, protein and vegetables at lunch, pasta with meatballs or lentil bolognese after the evening session. Banana, bread or a shake in between. Sounds unspectacular, and that's the point."],
        },
        {
          h: "How Visely helps",
          p: ["With the sport type \"Hybrid\", Visely adapts tips and the weekly plan. Under Discover you'll find recipes high in protein and carbs for hard days."],
        },
      ],
    },
  },
  {
    slug: "bodybuilder-klassiker",
    topic: "strength",
    minutes: 5,
    lessons: ["overload", "volume", "rir", "rep-range", "frequency", "rest-sets", "warmup", "rom", "deload", "beginner", "plateau", "tracking"],
    recipeFilter: "protein",
    de: {
      title: "Bodybuilder-Klassiker: was stimmt und was nicht",
      teaser: "Hähnchen mit Reis, sechs Mahlzeiten, Volumen: was du von Bodybuildern lernen kannst.",
      sections: [
        {
          p: ["Bodybuilder sind Spezialisten für Muskelaufbau. Vieles, was sie seit Jahrzehnten machen, ist heute gut belegt. Manches ist eher Gewohnheit."],
        },
        {
          h: "Was stimmt",
          p: [
            "Meal Prep: Wer vorkocht, isst planbarer und trifft sein Eiweiß. Hähnchen, Reis und Gemüse sind nicht magisch, aber einfach, günstig und leicht zu tracken.",
            "Progressive Überlastung: Muskeln wachsen, wenn das Training mit der Zeit schwerer wird, also mehr Gewicht, mehr Wiederholungen oder mehr Sätze. Wer seine Gewichte aufschreibt, sieht das.",
            "Viel Eiweiß, und genug Training: etwa 10 bis 20 harte Sätze pro Muskel und Woche, verteilt auf zwei Einheiten, sind für die meisten ein guter Bereich.",
          ],
        },
        {
          h: "Was nicht (mehr) stimmt",
          p: [
            "Sechs kleine Mahlzeiten „heizen den Stoffwechsel an“: nein. Die Mahlzeitenzahl ändert den Verbrauch kaum. 3 bis 5 Mahlzeiten mit genug Eiweiß sind genauso gut.",
            "Nur 8 bis 12 Wiederholungen bauen Muskeln: Muskeln wachsen von etwa 5 bis 30 Wiederholungen, solange die Sätze nah ans Muskelversagen gehen, etwa 1 bis 3 Wiederholungen davor.",
            "Muskelkater als Maßstab: Er zeigt vor allem Ungewohntes, nicht guten Fortschritt.",
          ],
        },
        {
          h: "So trainierst du klug",
          p: [
            "Starte mit Grundübungen und wenigen Sätzen, steiger dich langsam. Wärm dich mit leichten Sätzen auf, mach die volle Bewegung und gönn dir bei schweren Übungen 2 bis 3 Minuten Pause.",
            "Wenn es mehrere Wochen nicht weitergeht: Schlaf, Essen und Stress prüfen, dann eine leichtere Woche (Deload) einbauen oder die Übung wechseln.",
          ],
        },
      ],
    },
    en: {
      title: "Bodybuilding classics: what holds up",
      teaser: "Chicken and rice, six meals, volume: what you can learn from bodybuilders.",
      sections: [
        {
          p: ["Bodybuilders are specialists in building muscle. Much of what they've done for decades is well backed today. Some of it is more habit."],
        },
        {
          h: "What holds up",
          p: [
            "Meal prep: cooking ahead makes eating more predictable and helps you hit your protein. Chicken, rice and vegetables aren't magic, but simple, cheap and easy to track.",
            "Progressive overload: muscles grow when training gets harder over time, meaning more weight, more reps or more sets. Writing down your weights shows it.",
            "Lots of protein, and enough training: about 10 to 20 hard sets per muscle per week, split over two sessions, is a good range for most people.",
          ],
        },
        {
          h: "What doesn't (anymore)",
          p: [
            "Six small meals \"stoke the metabolism\": no. Meal count barely changes how much you burn. 3 to 5 meals with enough protein are just as good.",
            "Only 8 to 12 reps build muscle: muscle grows from about 5 to 30 reps, as long as sets go close to failure, about 1 to 3 reps short.",
            "Soreness as a yardstick: it mainly shows something unfamiliar, not good progress.",
          ],
        },
        {
          h: "Train smart",
          p: [
            "Start with compound lifts and few sets, build up slowly. Warm up with light sets, use the full range of motion and rest 2 to 3 minutes on heavy lifts.",
            "If nothing moves for several weeks: check sleep, food and stress, then add a lighter week (deload) or switch the exercise.",
          ],
        },
      ],
    },
  },
  {
    slug: "ausdauer-locker-ist-schnell",
    topic: "endurance",
    minutes: 4,
    lessons: ["polarized", "talk-test", "ten-percent", "long-session", "hr-max", "intervals", "pacing", "brick", "swim-technique", "transitions", "cadence", "bike-fit", "shoes", "team-repeat", "walking", "team-injury"],
    de: {
      title: "Ausdauer: warum locker schneller macht",
      teaser: "Die 80/20-Regel, der Sprechtest und wie du Verletzungen vermeidest.",
      sections: [
        {
          h: "80 % locker, 20 % hart",
          p: [
            "Die meisten erfolgreichen Ausdauersportler trainieren etwa 80 % ihrer Zeit locker und nur 20 % hart. Lockeres Training baut die Grundlage (Herz, Gefäße, Fettstoffwechsel) und erholt schnell, so bleibt Kraft für die harten Tage.",
            "Der häufigste Fehler ist das mittlere Tempo: zu schnell für die Grundlage, zu langsam für echte Reize.",
          ],
        },
        {
          h: "Wie locker ist locker?",
          p: ["Der Sprechtest: Du kannst ganze Sätze sprechen, ohne nach Luft zu schnappen. Mit Pulsuhr grob unter 75 % deines Maximalpulses. Die Formel 220 minus Alter ist nur eine Schätzung, die bei vielen um 10 Schläge daneben liegt."],
        },
        {
          h: "Harte Einheiten",
          p: ["Ein bis zwei harte Einheiten pro Woche reichen: Intervalle wie 4 × 4 Minuten zügig mit 3 Minuten Trabpause, oder ein Tempodauerlauf. Dazu eine lange, lockere Einheit am Wochenende."],
        },
        {
          h: "Gesund bleiben",
          p: [
            "Den Umfang pro Woche um höchstens etwa 10 % steigern und jede vierte Woche etwas zurücknehmen. Sehnen und Knochen passen sich langsamer an als Herz und Lunge.",
            "Zweimal die Woche Krafttraining (Beine, Rumpf, Waden) macht Läufer und Radfahrer robuster und oft auch schneller. Im Teamsport schützt es vor typischen Verletzungen.",
            "Im Wettkampf gleichmäßig oder leicht steigernd laufen. Wer zu schnell startet, zahlt am Ende doppelt.",
          ],
        },
      ],
    },
    en: {
      title: "Endurance: why easy makes you faster",
      teaser: "The 80/20 rule, the talk test and how to avoid injuries.",
      sections: [
        {
          h: "80 % easy, 20 % hard",
          p: [
            "Most successful endurance athletes train about 80 % of their time easy and only 20 % hard. Easy training builds the base (heart, vessels, fat burning) and recovers quickly, leaving energy for the hard days.",
            "The most common mistake is the middle pace: too fast for base, too slow for real stimulus.",
          ],
        },
        {
          h: "How easy is easy?",
          p: ["The talk test: you can speak full sentences without gasping. With a heart rate monitor roughly under 75 % of your max. The 220 minus age formula is only an estimate that's off by 10 beats for many people."],
        },
        {
          h: "Hard sessions",
          p: ["One or two hard sessions a week are enough: intervals like 4 × 4 minutes brisk with 3 minutes of jogging between, or a tempo run. Plus one long, easy session at the weekend."],
        },
        {
          h: "Staying healthy",
          p: [
            "Increase weekly volume by at most about 10 % and pull back a bit every fourth week. Tendons and bones adapt more slowly than heart and lungs.",
            "Strength training twice a week (legs, core, calves) makes runners and cyclists more robust and often faster. In team sports it protects against typical injuries.",
            "In a race, go even or slightly faster towards the end. Starting too fast costs double at the end.",
          ],
        },
      ],
    },
  },
  {
    slug: "schlaf-und-erholung",
    topic: "recovery",
    minutes: 4,
    lessons: ["sleep-hours", "sleep-habits", "sleep-hunger", "hrv", "resting-hr", "rest-days", "active-recovery", "doms", "sick", "stress", "cold", "overreaching", "nap", "taper"],
    de: {
      title: "Schlaf und Erholung: wo der Fortschritt passiert",
      teaser: "Training ist der Reiz, besser wirst du in der Pause. So nutzt du sie.",
      sections: [
        {
          h: "Schlaf zuerst",
          p: [
            "7 bis 9 Stunden sind für die meisten Erwachsenen das Ziel. Zu wenig Schlaf senkt die Leistung, verlangsamt die Erholung und macht hungriger, vor allem auf Süßes und Fettiges. In der Diät geht dann eher Muskel verloren.",
            "Was hilft: feste Zeiten auch am Wochenende, ein kühles, dunkles Zimmer, kein Koffein ab dem frühen Nachmittag, wenig Alkohol und das Handy nicht als Letztes. Ein Powernap von 10 bis 20 Minuten am frühen Nachmittag kann eine kurze Nacht etwas ausgleichen.",
          ],
        },
        {
          h: "Signale deines Körpers",
          p: [
            "HRV (Herzfrequenzvariabilität) und Ruhepuls zeigen grob, wie erholt du bist. Wichtig ist dein eigener Trend über Tage, nicht ein Wert oder der Vergleich mit anderen. Liegt der Ruhepuls mehrere Tage 5 bis 10 Schläge über normal, lieber locker machen.",
            "Anhaltend schlechte Leistung, unruhiger Schlaf, schlechte Laune und häufige Infekte deuten auf zu viel Training bei zu wenig Erholung hin.",
          ],
        },
        {
          h: "Ruhe richtig nutzen",
          p: [
            "Ruhetage sind Teil des Plans. Lockere Bewegung wie Spazieren oder leichtes Radfahren fördert die Erholung oft besser als komplettes Liegen.",
            "Bei Erkältung gilt grob: Symptome nur oberhalb des Halses, dann leicht bewegen ist okay. Fieber oder Gliederschmerzen bedeuten Pause.",
            "Eisbaden direkt nach dem Krafttraining kann den Muskelaufbau etwas bremsen. Für Ausdauer oder zwischen zwei Wettkämpfen ist es eher sinnvoll.",
          ],
        },
        {
          h: "So hilft dir Visely",
          p: ["Mit Garmin oder eigenen Einträgen zeigt Visely Schlaf, HRV und Ruhepuls und rät an schlechten Tagen zu einer lockeren Einheit."],
        },
      ],
    },
    en: {
      title: "Sleep and recovery: where progress happens",
      teaser: "Training is the stimulus, you improve during the break. Here's how to use it.",
      sections: [
        {
          h: "Sleep first",
          p: [
            "7 to 9 hours is the target for most adults. Too little sleep lowers performance, slows recovery and makes you hungrier, especially for sweet and fatty food. In a diet you then tend to lose more muscle.",
            "What helps: fixed times at weekends too, a cool, dark room, no caffeine after early afternoon, little alcohol and not your phone last thing. A 10 to 20 minute nap in the early afternoon can make up a little for a short night.",
          ],
        },
        {
          h: "Your body's signals",
          p: [
            "HRV (heart rate variability) and resting heart rate roughly show how recovered you are. What matters is your own trend over days, not a single value or comparing with others. If your resting heart rate is 5 to 10 beats above normal for several days, go easy.",
            "Lasting poor performance, restless sleep, low mood and frequent colds point to too much training with too little recovery.",
          ],
        },
        {
          h: "Use rest well",
          p: [
            "Rest days are part of the plan. Easy movement like walking or light cycling often helps recovery more than lying around.",
            "With a cold, roughly: symptoms only above the neck, light movement is okay. Fever or aching limbs mean rest.",
            "Ice baths right after lifting can slightly blunt muscle gain. For endurance or between two competitions they make more sense.",
          ],
        },
        {
          h: "How Visely helps",
          p: ["With Garmin or your own entries, Visely shows sleep, HRV and resting heart rate and suggests an easy session on bad days."],
        },
      ],
    },
  },
];

export function getArticle(slug: string): Article | null {
  return ARTICLES.find((a) => a.slug === slug) ?? null;
}

/** The article a lesson's "Mehr erfahren" opens, if any. */
export function articleForLesson(lessonId: string): Article | null {
  return ARTICLES.find((a) => a.lessons.includes(lessonId)) ?? null;
}
