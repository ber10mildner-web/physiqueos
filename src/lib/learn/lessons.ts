/**
 * "Wissen des Tages": short, fixed lessons on nutrition, strength, endurance
 * and recovery. Written by hand, no AI at runtime. Each lesson says for whom
 * it fits best (kind of sport, body goal, endurance discipline); a lesson
 * without a list fits everyone.
 *
 * Rules for the texts: plain facts that sport science broadly agrees on, said
 * as rules of thumb, no promises about health or cures, no advice that would
 * replace a doctor. Keep each text to two or three sentences.
 */
import type { SportType } from "@/lib/sport";
import type { GoalType } from "@/lib/body/goals";

export const LESSON_TOPICS = ["nutrition", "strength", "endurance", "recovery"] as const;
export type LessonTopic = (typeof LESSON_TOPICS)[number];
/** Endurance disciplines, read from the user's goal text (see disciplines()). */
export type Discipline = "run" | "bike" | "swim" | "tri";

interface Text {
  title: string;
  text: string;
}

export interface Lesson {
  id: string;
  topic: LessonTopic;
  sports?: SportType[];
  goals?: GoalType[];
  disciplines?: Discipline[];
  de: Text;
  en: Text;
}

const STRENGTH: SportType[] = ["gym", "hybrid", "general"];
const ENDURANCE: SportType[] = ["endurance", "hybrid", "team"];

export const LESSONS: Lesson[] = [
  // ── Ernährung ──────────────────────────────────────────────────────────────
  {
    id: "protein-amount",
    topic: "nutrition",
    sports: STRENGTH,
    de: {
      title: "Wie viel Eiweiß brauchst du?",
      text: "Für Muskelaufbau reichen den meisten etwa 1,6 g Eiweiß pro kg Körpergewicht am Tag. Mehr bringt laut Studien für den Muskelaufbau kaum zusätzlich etwas.",
    },
    en: {
      title: "How much protein do you need?",
      text: "For building muscle, about 1.6 g of protein per kg of body weight a day is enough for most people. Studies show little extra muscle from eating more.",
    },
  },
  {
    id: "protein-cut",
    topic: "nutrition",
    goals: ["fat_loss", "recomp"],
    de: {
      title: "Eiweiß in der Diät",
      text: "Im Kaloriendefizit lohnt sich eher das obere Ende, etwa 1,8 bis 2,2 g pro kg Körpergewicht. Eiweiß hilft, Muskeln zu halten, und macht satter als Fett oder Kohlenhydrate.",
    },
    en: {
      title: "Protein while dieting",
      text: "In a calorie deficit the upper end pays off, about 1.8 to 2.2 g per kg of body weight. Protein helps you keep muscle and fills you up more than fat or carbs.",
    },
  },
  {
    id: "protein-spread",
    topic: "nutrition",
    sports: STRENGTH,
    de: {
      title: "Eiweiß über den Tag verteilen",
      text: "Drei bis fünf Mahlzeiten mit je etwa 20 bis 40 g Eiweiß funktionieren besser als eine riesige Portion am Abend. Wichtiger als das perfekte Timing ist aber, dass die Tagesmenge stimmt.",
    },
    en: {
      title: "Spread protein over the day",
      text: "Three to five meals with about 20 to 40 g of protein each work better than one huge portion at night. Hitting your daily total still matters more than perfect timing.",
    },
  },
  {
    id: "fiber",
    topic: "nutrition",
    de: {
      title: "30 g Ballaststoffe",
      text: "Die Deutsche Gesellschaft für Ernährung empfiehlt mindestens 30 g Ballaststoffe am Tag, die meisten Menschen schaffen deutlich weniger. Gute Quellen sind Hülsenfrüchte, Haferflocken, Vollkornbrot, Gemüse und Beeren.",
    },
    en: {
      title: "30 g of fibre",
      text: "The German Nutrition Society recommends at least 30 g of fibre a day, and most people eat far less. Good sources are pulses, oats, wholegrain bread, vegetables and berries.",
    },
  },
  {
    id: "fiber-slow",
    topic: "nutrition",
    de: {
      title: "Ballaststoffe langsam steigern",
      text: "Wer plötzlich viel mehr Ballaststoffe isst, bekommt oft Blähungen. Steigere die Menge über ein bis zwei Wochen und trink genug dazu, dann gewöhnt sich die Verdauung meist gut daran.",
    },
    en: {
      title: "Increase fibre slowly",
      text: "Eating a lot more fibre all at once often causes bloating. Raise it over one to two weeks and drink enough with it, and digestion usually adapts well.",
    },
  },
  {
    id: "satiety",
    topic: "nutrition",
    goals: ["fat_loss"],
    de: {
      title: "Satt bleiben im Defizit",
      text: "Eiweiß, Ballaststoffe und viel Volumen machen satt, ohne viele Kalorien zu kosten: Gemüse, Suppen, Magerquark, Kartoffeln und Obst. Ein großer Teller Gemüse zur Hauptmahlzeit ist einer der einfachsten Tricks.",
    },
    en: {
      title: "Staying full in a deficit",
      text: "Protein, fibre and lots of volume fill you up without many calories: vegetables, soups, low-fat quark, potatoes and fruit. A big plate of vegetables with your main meal is one of the easiest tricks.",
    },
  },
  {
    id: "energy-density",
    topic: "nutrition",
    de: {
      title: "Was eine Kalorie ausmacht",
      text: "Fett hat etwa 9 kcal pro Gramm, Kohlenhydrate und Eiweiß je etwa 4 kcal, Alkohol etwa 7 kcal. Deshalb steckt in einem Esslöffel Öl (rund 10 g) schon so viel Energie wie in 200 g Erdbeeren.",
    },
    en: {
      title: "What a calorie is made of",
      text: "Fat has about 9 kcal per gram, carbs and protein about 4 kcal each, alcohol about 7 kcal. That is why one tablespoon of oil (around 10 g) holds as much energy as 200 g of strawberries.",
    },
  },
  {
    id: "liquid-calories",
    topic: "nutrition",
    goals: ["fat_loss", "maintain"],
    de: {
      title: "Kalorien aus dem Glas",
      text: "Saft, Limo, Milchkaffee und Alkohol liefern Energie, machen aber kaum satt. Wer hier spart oder auf zuckerfreie Varianten wechselt, hat oft schon einen guten Teil seines Defizits.",
    },
    en: {
      title: "Calories from the glass",
      text: "Juice, soft drinks, milky coffee and alcohol provide energy but hardly fill you up. Cutting back here or switching to sugar-free options often covers a good part of your deficit.",
    },
  },
  {
    id: "weight-fluctuation",
    topic: "nutrition",
    goals: ["fat_loss", "muscle_gain", "maintain", "recomp"],
    de: {
      title: "Warum die Waage springt",
      text: "Dein Gewicht schwankt von Tag zu Tag um 1 bis 2 kg, vor allem durch Wasser, Salz, Kohlenhydrate und Darminhalt. Aussagekräftig ist der 7-Tage-Schnitt, den Visely dir zeigt, nicht die einzelne Messung.",
    },
    en: {
      title: "Why the scale jumps",
      text: "Your weight moves by 1 to 2 kg from day to day, mostly from water, salt, carbs and gut content. The 7-day average Visely shows you is what counts, not a single weigh-in.",
    },
  },
  {
    id: "deficit-pace",
    topic: "nutrition",
    goals: ["fat_loss"],
    de: {
      title: "Wie schnell abnehmen?",
      text: "Etwa 0,5 bis 1 % deines Körpergewichts pro Woche gilt als gutes Tempo, um Fett zu verlieren und Muskeln zu halten. Schneller geht, kostet aber eher Muskeln, Kraft und Laune.",
    },
    en: {
      title: "How fast to lose weight?",
      text: "About 0.5 to 1 % of your body weight per week is a good pace to lose fat and keep muscle. Faster is possible but tends to cost muscle, strength and mood.",
    },
  },
  {
    id: "surplus",
    topic: "nutrition",
    goals: ["muscle_gain"],
    de: {
      title: "Kleiner Überschuss reicht",
      text: "Muskeln wachsen langsam. Für die meisten reicht ein Plus von etwa 200 bis 300 kcal am Tag, mehr landet vor allem als Fett. Wenn das Gewicht im Monat um mehr als 1 bis 2 % steigt, ist der Überschuss meist zu groß.",
    },
    en: {
      title: "A small surplus is enough",
      text: "Muscle grows slowly. For most people about 200 to 300 extra kcal a day is enough, more mostly ends up as fat. If your weight rises by more than 1 to 2 % a month, the surplus is usually too big.",
    },
  },
  {
    id: "recomp",
    topic: "nutrition",
    goals: ["recomp"],
    de: {
      title: "So klappt Recomp",
      text: "Gleichzeitig Fett verlieren und Muskeln aufbauen klappt am besten bei Einsteigern, Wiedereinsteigern und bei mehr Körperfett. Iss etwa auf Erhaltung mit viel Eiweiß, trainiere mit Steigerung und achte auf Bauchumfang und Kraft statt auf die Waage.",
    },
    en: {
      title: "How recomp works",
      text: "Losing fat and building muscle at the same time works best for beginners, people coming back and those with more body fat. Eat around maintenance with plenty of protein, train progressively and watch waist and strength rather than the scale.",
    },
  },
  {
    id: "carbs-ok",
    topic: "nutrition",
    de: {
      title: "Kohlenhydrate sind kein Feind",
      text: "Studien zeigen: Bei gleichen Kalorien und gleich viel Eiweiß nehmen Menschen mit wenig Kohlenhydraten ähnlich viel ab wie mit wenig Fett. Wähle die Verteilung, die du gut durchhältst, für hartes Training sind Kohlenhydrate der beste Treibstoff.",
    },
    en: {
      title: "Carbs are not the enemy",
      text: "Studies show that with the same calories and protein, people lose about as much on low carb as on low fat. Pick the split you can stick to; for hard training, carbs are the best fuel.",
    },
  },
  {
    id: "vitamin-d",
    topic: "nutrition",
    de: {
      title: "Vitamin D im Winter",
      text: "In Deutschland reicht die Sonne etwa von Oktober bis März kaum aus, damit die Haut genug Vitamin D bildet. Ob du etwas ergänzen solltest, zeigt eine Blutmessung beim Arzt besser als Raten.",
    },
    en: {
      title: "Vitamin D in winter",
      text: "In Germany the sun is too weak from roughly October to March for the skin to make much vitamin D. Whether you should supplement is better answered by a blood test at your doctor than by guessing.",
    },
  },
  {
    id: "b12",
    topic: "nutrition",
    de: {
      title: "Vitamin B12 bei pflanzlicher Ernährung",
      text: "Vitamin B12 steckt zuverlässig nur in tierischen Lebensmitteln. Wer vegan isst, sollte B12 laut Fachgesellschaften ergänzen, bei vegetarischer Ernährung lohnt ein Blick auf die Menge.",
    },
    en: {
      title: "Vitamin B12 on a plant-based diet",
      text: "Vitamin B12 is only reliably found in animal foods. Nutrition societies advise vegans to supplement it, and vegetarians should keep an eye on their intake.",
    },
  },
  {
    id: "iron",
    topic: "nutrition",
    sports: ENDURANCE,
    de: {
      title: "Eisen für Ausdauersportler",
      text: "Ausdauersportler und Frauen haben öfter zu wenig Eisen. Vitamin C in derselben Mahlzeit (z. B. Paprika, Zitrusfrüchte) verbessert die Aufnahme aus Pflanzen, Kaffee und Schwarztee direkt zum Essen verschlechtern sie. Bei Verdacht hilft eine Blutmessung.",
    },
    en: {
      title: "Iron for endurance athletes",
      text: "Endurance athletes and women run low on iron more often. Vitamin C in the same meal (e.g. peppers, citrus) improves absorption from plants, coffee and black tea with the meal reduce it. If in doubt, a blood test helps.",
    },
  },
  {
    id: "omega3",
    topic: "nutrition",
    de: {
      title: "Fetter Fisch",
      text: "Die DGE empfiehlt ein bis zwei Portionen Fisch pro Woche, davon eine fettreiche wie Lachs, Hering oder Makrele. Sie liefern Omega-3-Fettsäuren und Vitamin D, die sonst schwer zusammenzubekommen sind.",
    },
    en: {
      title: "Oily fish",
      text: "The German Nutrition Society recommends one to two portions of fish a week, one of them oily such as salmon, herring or mackerel. They provide omega-3 fats and vitamin D that are hard to get otherwise.",
    },
  },
  {
    id: "veg-fruit",
    topic: "nutrition",
    de: {
      title: "Fünf am Tag",
      text: "Drei Portionen Gemüse und zwei Portionen Obst am Tag, eine Portion ist etwa eine Handvoll. Je bunter, desto mehr verschiedene Vitamine und Mineralstoffe bekommst du ab.",
    },
    en: {
      title: "Five a day",
      text: "Three portions of vegetables and two of fruit a day, one portion is about a handful. The more colourful, the more different vitamins and minerals you get.",
    },
  },
  {
    id: "hydration",
    topic: "nutrition",
    de: {
      title: "Genug trinken",
      text: "Als grober Richtwert gelten etwa 1,5 Liter Getränke am Tag, dazu kommt Wasser aus dem Essen. Beim Schwitzen brauchst du mehr. Heller, blassgelber Urin ist ein einfaches Zeichen, dass du gut versorgt bist.",
    },
    en: {
      title: "Drink enough",
      text: "About 1.5 litres of drinks a day is a rough guide, plus water from food. When you sweat you need more. Pale yellow urine is a simple sign that you are well hydrated.",
    },
  },
  {
    id: "creatine",
    topic: "nutrition",
    sports: ["gym", "hybrid", "team"],
    de: {
      title: "Kreatin",
      text: "Kreatin ist eines der am besten untersuchten Supplemente für Kraft und Muskelaufbau. 3 bis 5 g am Tag reichen, eine Ladephase ist nicht nötig. Am Anfang steigt das Gewicht oft um etwa 1 kg, weil der Muskel Wasser speichert, das ist kein Fett.",
    },
    en: {
      title: "Creatine",
      text: "Creatine is one of the best-studied supplements for strength and muscle. 3 to 5 g a day is enough, no loading phase needed. Weight often goes up by about 1 kg at first because muscles store water, that is not fat.",
    },
  },
  {
    id: "caffeine",
    topic: "nutrition",
    de: {
      title: "Koffein vor dem Training",
      text: "Etwa 3 mg Koffein pro kg Körpergewicht, 30 bis 60 Minuten vorher, kann die Leistung messbar verbessern. Mehr bringt selten mehr. Koffein wirkt viele Stunden, also abends besser weglassen, sonst leidet der Schlaf.",
    },
    en: {
      title: "Caffeine before training",
      text: "About 3 mg of caffeine per kg of body weight, 30 to 60 minutes before, can measurably improve performance. More rarely helps more. Caffeine lasts many hours, so skip it in the evening or your sleep suffers.",
    },
  },
  {
    id: "eighty-twenty-food",
    topic: "nutrition",
    de: {
      title: "Kein Lebensmittel ist verboten",
      text: "Strenge Verbote führen oft zu Heißhunger und Abbrüchen. Wenn der Großteil deiner Ernährung aus nährstoffreichen Lebensmitteln besteht, passt ein Stück Kuchen problemlos in den Plan. Durchhalten schlägt Perfektion.",
    },
    en: {
      title: "No food is forbidden",
      text: "Strict bans often lead to cravings and giving up. When most of your diet is nutrient-rich food, a slice of cake fits the plan just fine. Consistency beats perfection.",
    },
  },
  {
    id: "labels",
    topic: "nutrition",
    de: {
      title: "Etiketten richtig lesen",
      text: "Vergleiche Lebensmittel immer pro 100 g, Portionsangaben sind oft unrealistisch klein. Die Zutatenliste ist nach Menge sortiert: Was vorne steht, steckt am meisten drin.",
    },
    en: {
      title: "Reading labels",
      text: "Always compare foods per 100 g, serving sizes are often unrealistically small. The ingredient list is sorted by amount: what comes first makes up the most.",
    },
  },
  {
    id: "pre-workout-meal",
    topic: "nutrition",
    de: {
      title: "Essen vor dem Training",
      text: "Eine normale Mahlzeit etwa 2 bis 3 Stunden vorher oder ein kleiner, leicht verdaulicher Snack 30 bis 60 Minuten vorher, zum Beispiel eine Banane. Probier aus, was dein Magen verträgt.",
    },
    en: {
      title: "Eating before training",
      text: "A normal meal about 2 to 3 hours before, or a small, easily digested snack 30 to 60 minutes before, like a banana. Try out what your stomach handles.",
    },
  },
  {
    id: "post-workout",
    topic: "nutrition",
    sports: STRENGTH,
    de: {
      title: "Das „anabole Fenster“",
      text: "Du musst nicht direkt nach dem Training einen Shake trinken. Eine eiweißreiche Mahlzeit in den Stunden davor oder danach reicht. Entscheidend ist die Eiweißmenge über den ganzen Tag.",
    },
    en: {
      title: 'The "anabolic window"',
      text: "You don't need a shake right after training. A protein-rich meal in the hours before or after is enough. What counts is your protein over the whole day.",
    },
  },
  {
    id: "sleep-hunger",
    topic: "nutrition",
    goals: ["fat_loss"],
    de: {
      title: "Schlaf und Hunger",
      text: "Nach zu wenig Schlaf essen Menschen in Studien im Schnitt mehr und greifen öfter zu Süßem. Wer in der Diät gut schläft, hat es mit dem Hunger deutlich leichter.",
    },
    en: {
      title: "Sleep and hunger",
      text: "In studies, people eat more on average after too little sleep and reach for sweets more often. Sleeping well makes hunger in a diet much easier to handle.",
    },
  },
  {
    id: "alcohol",
    topic: "nutrition",
    de: {
      title: "Alkohol und Fortschritt",
      text: "Alkohol liefert viele Kalorien ohne Nährstoffe, verschlechtert den Schlaf und kann in größeren Mengen den Muskelaufbau nach dem Training bremsen. Weniger ist für Training und Ziel fast immer besser.",
    },
    en: {
      title: "Alcohol and progress",
      text: "Alcohol brings lots of calories without nutrients, worsens sleep and in larger amounts can slow muscle building after training. Less is almost always better for training and your goal.",
    },
  },
  {
    id: "neat",
    topic: "nutrition",
    goals: ["fat_loss", "maintain"],
    de: {
      title: "Schritte zählen mehr als gedacht",
      text: "Alltagsbewegung wie Gehen und Treppensteigen verbraucht oft mehr als das Training selbst. In einer Diät bewegt man sich unbewusst weniger. Ein festes Schrittziel hält den Verbrauch stabil.",
    },
    en: {
      title: "Steps count more than you think",
      text: "Everyday movement like walking and taking the stairs often burns more than the workout itself. In a diet, people unconsciously move less. A fixed step goal keeps your burn steady.",
    },
  },
  {
    id: "weekend",
    topic: "nutrition",
    goals: ["fat_loss"],
    de: {
      title: "Das Wochenende zählt mit",
      text: "Fünf Tage Defizit und zwei Tage ohne Plan können das Defizit der ganzen Woche aufheben. Plane Essen mit Freunden lieber ein und spar unter der Woche ein paar Kalorien dafür an.",
    },
    en: {
      title: "The weekend counts too",
      text: "Five days in a deficit and two days without a plan can cancel out the whole week. Plan meals out with friends instead and save a few calories for them during the week.",
    },
  },

  // ── Krafttraining ─────────────────────────────────────────────────────────
  {
    id: "overload",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Progressive Überlastung",
      text: "Muskeln wachsen, wenn du ihnen mit der Zeit mehr abverlangst: etwas mehr Gewicht, eine Wiederholung mehr oder ein Satz mehr. Schreib deine Sätze mit, sonst weißt du nicht, was du schlagen musst.",
    },
    en: {
      title: "Progressive overload",
      text: "Muscles grow when you ask more of them over time: a bit more weight, one more rep or one more set. Log your sets, or you won't know what to beat.",
    },
  },
  {
    id: "volume",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Wie viele Sätze pro Muskel?",
      text: "Als Richtwert gelten etwa 10 bis 20 harte Sätze pro Muskelgruppe und Woche. Einsteiger kommen mit weniger aus. Steigere lieber langsam, als gleich mit dem Maximum anzufangen.",
    },
    en: {
      title: "How many sets per muscle?",
      text: "A common guide is about 10 to 20 hard sets per muscle group a week. Beginners need fewer. Build up slowly rather than starting at the maximum.",
    },
  },
  {
    id: "rir",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Nah ans Muskelversagen",
      text: "Ein Satz bringt am meisten, wenn du danach nur noch etwa 0 bis 3 Wiederholungen geschafft hättest. Nicht jeder Satz muss bis zum Versagen gehen, das kostet viel Erholung, gerade bei schweren Grundübungen.",
    },
    en: {
      title: "Close to failure",
      text: "A set does the most when you could only have done about 0 to 3 more reps. Not every set needs to go to failure, which costs a lot of recovery, especially on heavy compound lifts.",
    },
  },
  {
    id: "rep-range",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Welcher Wiederholungsbereich?",
      text: "Für Muskelaufbau funktionieren Studien zufolge etwa 5 bis 30 Wiederholungen, solange du nah ans Versagen gehst. Für Maximalkraft sind schwere Sätze mit wenigen Wiederholungen besser.",
    },
    en: {
      title: "Which rep range?",
      text: "For muscle growth, studies show roughly 5 to 30 reps work as long as you go close to failure. For maximal strength, heavy sets with few reps are better.",
    },
  },
  {
    id: "frequency",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Jeden Muskel zweimal pro Woche",
      text: "Bei gleicher Satzzahl schneidet es meist etwas besser ab, einen Muskel zweimal pro Woche zu trainieren statt einmal. Ganzkörper- oder Oberkörper/Unterkörper-Pläne machen das einfach.",
    },
    en: {
      title: "Each muscle twice a week",
      text: "With the same number of sets, training a muscle twice a week usually does a bit better than once. Full-body or upper/lower plans make that easy.",
    },
  },
  {
    id: "rest-sets",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Pausen zwischen den Sätzen",
      text: "Bei Grundübungen wie Kniebeugen oder Bankdrücken bringen 2 bis 3 Minuten Pause mehr als eine Minute, weil du im nächsten Satz mehr schaffst. Bei kleinen Übungen reichen oft 1 bis 2 Minuten.",
    },
    en: {
      title: "Rest between sets",
      text: "On compound lifts like squats or bench press, 2 to 3 minutes of rest beats one minute because you get more done in the next set. Small exercises often need only 1 to 2 minutes.",
    },
  },
  {
    id: "warmup",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Aufwärmsätze",
      text: "Vor schweren Sätzen helfen zwei bis drei Aufwärmsätze mit steigendem Gewicht und wenigen Wiederholungen. So bereitest du Gelenke und Technik vor, ohne dich schon müde zu machen.",
    },
    en: {
      title: "Warm-up sets",
      text: "Before heavy sets, two or three warm-up sets with rising weight and few reps help. They prepare joints and technique without tiring you out.",
    },
  },
  {
    id: "rom",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Volle Bewegung",
      text: "Übungen über den vollen Bewegungsumfang, besonders in der gedehnten Position, bringen für den Muskelaufbau meist mehr als halbe Wiederholungen. Lieber etwas weniger Gewicht und saubere Technik.",
    },
    en: {
      title: "Full range of motion",
      text: "Exercises through the full range, especially in the stretched position, usually build more muscle than half reps. Better a little less weight and clean technique.",
    },
  },
  {
    id: "deload",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Entlastungswoche",
      text: "Wenn sich nach einigen Wochen harten Trainings Müdigkeit und Gelenkschmerzen stapeln, hilft eine leichtere Woche mit etwa halb so vielen Sätzen. Danach geht es oft besser weiter als vorher.",
    },
    en: {
      title: "Deload week",
      text: "When fatigue and achy joints pile up after weeks of hard training, a lighter week with about half the sets helps. Progress often picks up better afterwards.",
    },
  },
  {
    id: "strength-cut",
    topic: "strength",
    goals: ["fat_loss"],
    de: {
      title: "Krafttraining in der Diät",
      text: "Trainiere in der Diät weiter schwer, das ist das Signal an den Körper, die Muskeln zu behalten. Wenn die Erholung leidet, nimm lieber ein paar Sätze weg als Gewicht. Bleibt die Kraft stabil, behältst du in der Regel auch die Muskeln.",
    },
    en: {
      title: "Strength training while dieting",
      text: "Keep training heavy in a diet, that is the signal for your body to keep its muscle. If recovery suffers, drop a few sets rather than weight. If your strength holds, you are usually keeping your muscle too.",
    },
  },
  {
    id: "beginner",
    topic: "strength",
    sports: ["gym", "general"],
    de: {
      title: "Einfach anfangen",
      text: "Am Anfang reicht ein einfacher Ganzkörperplan an drei Tagen pro Woche mit wenigen Grundübungen. Einsteiger machen schnell Fortschritte, auch ohne ausgefeiltes Programm. Regelmäßigkeit ist wichtiger als der perfekte Plan.",
    },
    en: {
      title: "Start simple",
      text: "To start, a simple full-body plan on three days a week with a few compound lifts is enough. Beginners progress quickly even without a fancy programme. Regularity matters more than the perfect plan.",
    },
  },
  {
    id: "plateau",
    topic: "strength",
    sports: STRENGTH,
    de: {
      title: "Wenn es stagniert",
      text: "Geht es wochenlang nicht voran, prüf zuerst Schlaf, Kalorien und Eiweiß, dann das Programm. Ändere immer nur eine Sache auf einmal, sonst weißt du nicht, was geholfen hat.",
    },
    en: {
      title: "When progress stalls",
      text: "If nothing moves for weeks, check sleep, calories and protein first, then the programme. Change one thing at a time, or you won't know what helped.",
    },
  },
  {
    id: "interference",
    topic: "strength",
    sports: ["hybrid"],
    de: {
      title: "Kraft und Ausdauer kombinieren",
      text: "Ausdauertraining bremst den Kraftaufbau weniger als oft behauptet. Lege harte Beineinheiten und harte Läufe oder Radeinheiten aber möglichst auf verschiedene Tage oder mindestens 6 Stunden auseinander.",
    },
    en: {
      title: "Combining strength and endurance",
      text: "Endurance training slows strength gains less than often claimed. Still, put hard leg days and hard runs or rides on different days, or at least 6 hours apart.",
    },
  },
  {
    id: "strength-for-endurance",
    topic: "strength",
    sports: ["endurance", "hybrid"],
    de: {
      title: "Krafttraining für Ausdauersportler",
      text: "Zwei Krafteinheiten pro Woche mit eher schweren Gewichten für Beine und Rumpf können die Laufökonomie verbessern und machen dich robuster. Du wirst davon nicht schwer, wenn du nicht im Überschuss isst.",
    },
    en: {
      title: "Strength training for endurance athletes",
      text: "Two strength sessions a week with fairly heavy weights for legs and core can improve running economy and make you more robust. It won't make you bulky unless you eat in a surplus.",
    },
  },
  {
    id: "team-injury",
    topic: "strength",
    sports: ["team"],
    de: {
      title: "Verletzungen vorbeugen im Teamsport",
      text: "Gezieltes Krafttraining senkt das Verletzungsrisiko im Teamsport deutlich. Gut untersucht sind zum Beispiel Nordic Hamstring Curls für die hintere Oberschenkelmuskulatur und Aufwärmprogramme wie FIFA 11+.",
    },
    en: {
      title: "Preventing injuries in team sports",
      text: "Targeted strength training clearly lowers injury risk in team sports. Well studied examples are Nordic hamstring curls for the hamstrings and warm-up programmes like FIFA 11+.",
    },
  },
  {
    id: "tracking",
    topic: "strength",
    de: {
      title: "Was du misst, verbesserst du",
      text: "Wer sein Training aufschreibt, steigert sich gezielter. In Visely siehst du pro Übung deinen besten Satz und den Kraftverlauf. Ein Blick vor dem Satz zeigt dir, was heute dran ist.",
    },
    en: {
      title: "What you measure, you improve",
      text: "Logging your training lets you progress on purpose. Visely shows your best set and strength trend per exercise. A glance before the set tells you what to aim for today.",
    },
  },

  // ── Ausdauer ──────────────────────────────────────────────────────────────
  {
    id: "polarized",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Die 80/20-Regel",
      text: "Gute Ausdauersportler trainieren grob 80 % ihrer Zeit locker und nur etwa 20 % hart. Wer jede Einheit „mittelhart“ läuft, ist für die harten Tage oft zu müde und für die Grundlage zu schnell.",
    },
    en: {
      title: "The 80/20 rule",
      text: 'Good endurance athletes train roughly 80 % of their time easy and only about 20 % hard. Running every session "medium hard" often leaves you too tired for hard days and too fast for base work.',
    },
  },
  {
    id: "talk-test",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Der Sprechtest",
      text: "Locker heißt: Du kannst dabei noch in ganzen Sätzen reden. Das ist ein einfacher Ersatz für Pulszonen und funktioniert auch ohne Uhr.",
    },
    en: {
      title: "The talk test",
      text: "Easy means you can still speak in full sentences. It is a simple stand-in for heart rate zones and works without a watch.",
    },
  },
  {
    id: "ten-percent",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Umfang langsam steigern",
      text: "Als Faustregel gilt: Wochenumfang um höchstens etwa 10 % steigern und alle 3 bis 4 Wochen eine leichtere Woche einbauen. Sehnen und Knochen passen sich langsamer an als Herz und Lunge.",
    },
    en: {
      title: "Increase volume slowly",
      text: "Rule of thumb: raise weekly volume by about 10 % at most and add a lighter week every 3 to 4 weeks. Tendons and bones adapt more slowly than heart and lungs.",
    },
  },
  {
    id: "long-session",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Die lange Einheit",
      text: "Ein langer, lockerer Lauf oder eine lange Ausfahrt pro Woche baut die Grundlagenausdauer auf. Beim Laufen sollte der lange Lauf grob nicht mehr als ein Drittel deines Wochenumfangs ausmachen.",
    },
    en: {
      title: "The long session",
      text: "One long, easy run or ride a week builds your aerobic base. For running, the long run should roughly not be more than a third of your weekly volume.",
    },
  },
  {
    id: "hr-max",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Maximalpuls schätzen",
      text: "Die Formel „220 minus Alter“ liegt bei vielen Menschen 10 Schläge oder mehr daneben. Pulszonen werden genauer, wenn du sie aus einem Test oder deinem höchsten Puls in harten Einheiten ableitest.",
    },
    en: {
      title: "Estimating max heart rate",
      text: 'The "220 minus age" formula is off by 10 beats or more for many people. Heart rate zones get more accurate when you base them on a test or your highest pulse in hard sessions.',
    },
  },
  {
    id: "intervals",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Intervalle für die Fitness",
      text: "Harte Intervalle wie 4 × 4 Minuten mit lockeren Pausen dazwischen verbessern die maximale Sauerstoffaufnahme gut. Ein bis zwei harte Einheiten pro Woche reichen, der Rest bleibt locker.",
    },
    en: {
      title: "Intervals for fitness",
      text: "Hard intervals like 4 × 4 minutes with easy recoveries improve maximal oxygen uptake well. One or two hard sessions a week are enough, keep the rest easy.",
    },
  },
  {
    id: "fueling",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Essen unterwegs",
      text: "Bei Einheiten über etwa 60 bis 90 Minuten helfen 30 bis 60 g Kohlenhydrate pro Stunde, zum Beispiel Gels, Riegel oder ein Sportgetränk. Bei sehr langen Wettkämpfen gehen trainiert auch bis zu 90 g.",
    },
    en: {
      title: "Fuelling on the go",
      text: "For sessions over about 60 to 90 minutes, 30 to 60 g of carbs per hour helps, e.g. gels, bars or a sports drink. In very long races, trained athletes can handle up to 90 g.",
    },
  },
  {
    id: "carb-loading",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    de: {
      title: "Carb-Loading",
      text: "Vor Wettkämpfen über etwa 90 Minuten lohnt es sich, ein bis zwei Tage vorher viele Kohlenhydrate zu essen, grob 8 bis 12 g pro kg Körpergewicht. Ballaststoffarme Quellen wie Weißbrot oder Reis sind dann leichter für den Magen.",
    },
    en: {
      title: "Carb loading",
      text: "Before races over about 90 minutes it pays to eat lots of carbs one to two days ahead, roughly 8 to 12 g per kg of body weight. Low-fibre sources like white bread or rice are easier on the stomach then.",
    },
  },
  {
    id: "train-gut",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    de: {
      title: "Den Magen trainieren",
      text: "Der Magen gewöhnt sich an Essen beim Sport. Teste Gels, Riegel und Getränke in langen Trainingseinheiten, nicht erst im Wettkampf. Am Wettkampftag gilt: nichts Neues.",
    },
    en: {
      title: "Train your gut",
      text: "Your stomach gets used to eating during exercise. Test gels, bars and drinks in long training sessions, not on race day. On race day: nothing new.",
    },
  },
  {
    id: "pacing",
    topic: "endurance",
    sports: ENDURANCE,
    de: {
      title: "Klug einteilen",
      text: "Die meisten starten im Wettkampf zu schnell. Ein gleichmäßiges Tempo oder eine etwas schnellere zweite Hälfte bringt dich meist schneller ins Ziel als ein Einbruch nach zu schnellem Beginn.",
    },
    en: {
      title: "Pace it smart",
      text: "Most people start races too fast. An even pace or a slightly faster second half usually gets you to the finish sooner than fading after a fast start.",
    },
  },
  {
    id: "brick",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    disciplines: ["tri"],
    de: {
      title: "Koppeltraining im Triathlon",
      text: "Direkt nach dem Radfahren fühlen sich die Beine beim Laufen schwer an. Kurze Koppeleinheiten, zum Beispiel 10 bis 20 Minuten locker laufen nach dem Rad, gewöhnen deinen Körper an den Wechsel.",
    },
    en: {
      title: "Brick sessions in triathlon",
      text: "Right after cycling, your legs feel heavy when running. Short brick sessions, e.g. 10 to 20 minutes of easy running after a ride, get your body used to the switch.",
    },
  },
  {
    id: "swim-technique",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    disciplines: ["tri", "swim"],
    de: {
      title: "Schwimmen ist Technik",
      text: "Beim Schwimmen bringt bessere Technik oft mehr als mehr Fitness, gerade für Einsteiger. Technikübungen und ein paar Stunden mit einem Trainer oder in einem Kurs zahlen sich schnell aus.",
    },
    en: {
      title: "Swimming is technique",
      text: "In swimming, better technique often brings more than more fitness, especially for beginners. Drills and a few sessions with a coach or a course pay off quickly.",
    },
  },
  {
    id: "transitions",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    disciplines: ["tri"],
    de: {
      title: "Wechsel üben",
      text: "Im Triathlon zählt die Wechselzeit mit. Üb das Umziehen und die Reihenfolge deiner Sachen ein paarmal zu Hause, dann sparst du am Wettkampftag Zeit und Nerven.",
    },
    en: {
      title: "Practise transitions",
      text: "In triathlon, transition time counts. Practise changing and the order of your gear a few times at home, and you'll save time and nerves on race day.",
    },
  },
  {
    id: "cadence",
    topic: "endurance",
    sports: ["endurance", "hybrid", "general"],
    disciplines: ["run", "tri"],
    de: {
      title: "Schrittfrequenz beim Laufen",
      text: "Du musst nicht auf 180 Schritte pro Minute kommen. Wer mit langen Schritten weit vor dem Körper aufsetzt, kann die Frequenz aber um etwa 5 % erhöhen, das senkt oft die Belastung für Knie und Hüfte.",
    },
    en: {
      title: "Running cadence",
      text: "You don't need to hit 180 steps a minute. If you land far in front of your body with long strides, raising cadence by about 5 % often reduces the load on knees and hips.",
    },
  },
  {
    id: "bike-fit",
    topic: "endurance",
    sports: ["endurance", "hybrid"],
    disciplines: ["bike", "tri"],
    de: {
      title: "Die richtige Sitzposition",
      text: "Eine passende Sitzhöhe und Position auf dem Rad beugt Knie- und Rückenschmerzen vor und spart Kraft. Bei längeren Ausfahrten lohnt sich ein professionelles Bike-Fitting.",
    },
    en: {
      title: "The right position",
      text: "A fitting saddle height and position on the bike helps avoid knee and back pain and saves energy. For longer rides, a professional bike fit is worth it.",
    },
  },
  {
    id: "shoes",
    topic: "endurance",
    sports: ["endurance", "hybrid", "general"],
    disciplines: ["run", "tri"],
    de: {
      title: "Laufschuhe nach Gefühl",
      text: "Kein Schuhtyp verhindert Verletzungen zuverlässig. Studien sprechen am ehesten dafür, den Schuh zu wählen, der sich bequem anfühlt. Neue Modelle langsam einlaufen.",
    },
    en: {
      title: "Running shoes by feel",
      text: "No shoe type reliably prevents injuries. Studies best support choosing the shoe that feels comfortable. Break in new models gradually.",
    },
  },
  {
    id: "team-repeat",
    topic: "endurance",
    sports: ["team"],
    de: {
      title: "Fit für 90 Minuten",
      text: "Im Teamsport zählt, immer wieder sprinten und sich schnell erholen zu können. Kurze, harte Intervalle mit kurzen Pausen bilden das besser ab als lange, gleichmäßige Läufe.",
    },
    en: {
      title: "Fit for 90 minutes",
      text: "In team sports, what counts is sprinting again and again and recovering quickly. Short, hard intervals with short breaks mimic that better than long, steady runs.",
    },
  },
  {
    id: "game-day",
    topic: "endurance",
    sports: ["team"],
    de: {
      title: "Essen am Spieltag",
      text: "Eine kohlenhydratreiche Mahlzeit etwa 3 Stunden vor dem Spiel füllt die Speicher. Nach dem Spiel helfen Kohlenhydrate und Eiweiß, damit du fürs nächste Training wieder fit bist.",
    },
    en: {
      title: "Eating on game day",
      text: "A carb-rich meal about 3 hours before the game fills your stores. After the game, carbs and protein help you be ready for the next session.",
    },
  },
  {
    id: "walking",
    topic: "endurance",
    sports: ["general", "gym"],
    de: {
      title: "Gehen ist Training",
      text: "Zügiges Gehen ist einfache, gelenkschonende Ausdauer. Die WHO empfiehlt Erwachsenen mindestens 150 Minuten moderate Bewegung pro Woche, also zum Beispiel fünfmal 30 Minuten.",
    },
    en: {
      title: "Walking is training",
      text: "Brisk walking is simple, joint-friendly cardio. The WHO recommends adults get at least 150 minutes of moderate activity a week, for example five times 30 minutes.",
    },
  },

  // ── Erholung ──────────────────────────────────────────────────────────────
  {
    id: "sleep-hours",
    topic: "recovery",
    de: {
      title: "Wie viel Schlaf?",
      text: "Für Erwachsene werden 7 bis 9 Stunden Schlaf empfohlen. Wer hart trainiert, profitiert eher vom oberen Bereich. Schlaf ist das wirksamste und günstigste Erholungsmittel.",
    },
    en: {
      title: "How much sleep?",
      text: "Adults are advised to sleep 7 to 9 hours. If you train hard, you tend to benefit from the upper end. Sleep is the most effective and cheapest recovery tool.",
    },
  },
  {
    id: "sleep-habits",
    topic: "recovery",
    de: {
      title: "Besser schlafen",
      text: "Regelmäßige Schlafenszeiten, ein dunkles und kühles Zimmer und kein Koffein am Nachmittag helfen vielen. Auch das Handy eine Weile vor dem Schlafen wegzulegen erleichtert das Abschalten.",
    },
    en: {
      title: "Sleeping better",
      text: "Regular bedtimes, a dark and cool room and no caffeine in the afternoon help many people. Putting your phone away a while before bed also makes it easier to switch off.",
    },
  },
  {
    id: "hrv",
    topic: "recovery",
    sports: ENDURANCE,
    de: {
      title: "HRV richtig lesen",
      text: "Die Herzfrequenzvariabilität ist sehr individuell, ein Vergleich mit anderen sagt wenig. Aussagekräftig ist dein eigener Trend: Liegt sie mehrere Tage deutlich unter deinem Schnitt, ist der Körper oft gestresst.",
    },
    en: {
      title: "Reading HRV",
      text: "Heart rate variability is very individual, comparing with others tells you little. Your own trend is what counts: several days clearly below your average often mean your body is stressed.",
    },
  },
  {
    id: "resting-hr",
    topic: "recovery",
    de: {
      title: "Ruhepuls als Warnsignal",
      text: "Ist dein Ruhepuls morgens mehrere Tage um 5 oder mehr Schläge erhöht, kann das auf Müdigkeit, Stress oder einen beginnenden Infekt hindeuten. Dann lieber einen Gang runterschalten.",
    },
    en: {
      title: "Resting heart rate as a warning",
      text: "If your morning resting heart rate is 5 or more beats higher for several days, it can point to fatigue, stress or an oncoming illness. Then it's better to ease off.",
    },
  },
  {
    id: "rest-days",
    topic: "recovery",
    de: {
      title: "Fortschritt passiert in der Pause",
      text: "Training setzt den Reiz, stärker wirst du in der Erholung danach. Ruhetage sind deshalb Teil des Plans und kein verlorener Tag.",
    },
    en: {
      title: "Progress happens during rest",
      text: "Training sets the stimulus, you get stronger in the recovery afterwards. Rest days are part of the plan, not a lost day.",
    },
  },
  {
    id: "active-recovery",
    topic: "recovery",
    de: {
      title: "Aktive Erholung",
      text: "Lockere Bewegung wie Spazierengehen, leichtes Radfahren oder Schwimmen an Ruhetagen fühlt sich für viele besser an als komplettes Sitzen. Wichtig ist, dass es wirklich locker bleibt.",
    },
    en: {
      title: "Active recovery",
      text: "Easy movement like walking, light cycling or swimming on rest days feels better than sitting all day for many people. The key is keeping it truly easy.",
    },
  },
  {
    id: "doms",
    topic: "recovery",
    sports: STRENGTH,
    de: {
      title: "Muskelkater ist kein Maßstab",
      text: "Starker Muskelkater heißt nicht, dass das Training besonders gut war. Er tritt vor allem bei neuen Übungen auf und wird mit der Zeit weniger. Dehnen verhindert ihn laut Studien kaum.",
    },
    en: {
      title: "Soreness is no yardstick",
      text: "Being very sore doesn't mean the workout was especially good. It mostly comes with new exercises and fades over time. Studies show stretching hardly prevents it.",
    },
  },
  {
    id: "sick",
    topic: "recovery",
    de: {
      title: "Training bei Erkältung",
      text: "Faustregel: Bei leichten Beschwerden nur oberhalb des Halses (Schnupfen) ist lockere Bewegung oft in Ordnung. Bei Fieber, Gliederschmerzen oder Husten lieber pausieren und im Zweifel ärztlich abklären lassen.",
    },
    en: {
      title: "Training with a cold",
      text: "Rule of thumb: with mild symptoms only above the neck (runny nose), easy movement is often fine. With fever, body aches or a cough, rest, and if in doubt see a doctor.",
    },
  },
  {
    id: "stress",
    topic: "recovery",
    de: {
      title: "Stress zählt mit",
      text: "Prüfungen, Arbeit und wenig Schlaf belasten den Körper genauso wie Training. In stressigen Phasen ist es klug, Umfang oder Intensität etwas zu senken, statt den Plan stur durchzuziehen.",
    },
    en: {
      title: "Stress counts too",
      text: "Exams, work and little sleep strain your body just like training does. In stressful phases it is smart to lower volume or intensity a bit instead of forcing the plan.",
    },
  },
  {
    id: "cold",
    topic: "recovery",
    sports: STRENGTH,
    goals: ["muscle_gain", "recomp"],
    de: {
      title: "Eisbad nach dem Krafttraining?",
      text: "Kaltwasserbäder direkt nach dem Krafttraining können den Muskelaufbau laut Studien etwas bremsen. Wenn Muskelaufbau dein Ziel ist, lass zwischen Training und Kälte lieber ein paar Stunden Abstand.",
    },
    en: {
      title: "Ice bath after lifting?",
      text: "Studies suggest cold water baths right after strength training can slightly blunt muscle growth. If building muscle is your goal, leave a few hours between training and cold.",
    },
  },
  {
    id: "overreaching",
    topic: "recovery",
    de: {
      title: "Zu viel des Guten",
      text: "Leistung stagniert, Schlaf wird schlechter, Lust aufs Training sinkt, Muskeln bleiben lange müde: Das können Zeichen sein, dass Training und Erholung nicht mehr zusammenpassen. Ein paar leichte Tage helfen meist.",
    },
    en: {
      title: "Too much of a good thing",
      text: "Performance stalls, sleep gets worse, motivation drops, muscles stay tired for long: these can be signs that training and recovery no longer match. A few easy days usually help.",
    },
  },
  {
    id: "nap",
    topic: "recovery",
    de: {
      title: "Powernap",
      text: "Ein kurzer Mittagsschlaf von 10 bis 20 Minuten kann Müdigkeit senken, ohne dass du benommen aufwachst. Zu spät am Tag kann er aber den Nachtschlaf stören.",
    },
    en: {
      title: "Power nap",
      text: "A short nap of 10 to 20 minutes can reduce tiredness without waking up groggy. Too late in the day, though, it can disturb your night's sleep.",
    },
  },
  {
    id: "taper",
    topic: "recovery",
    sports: ["endurance", "hybrid"],
    de: {
      title: "Tapering vor dem Wettkampf",
      text: "In den letzten ein bis zwei Wochen vor einem wichtigen Wettkampf den Umfang deutlich senken, die Intensität aber kurz beibehalten. So kommst du erholt und trotzdem spritzig an den Start.",
    },
    en: {
      title: "Tapering before a race",
      text: "In the last one to two weeks before an important race, cut volume clearly but keep some short intensity. That way you start rested and still sharp.",
    },
  },
];
