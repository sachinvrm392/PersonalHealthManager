import { createClient } from "@supabase/supabase-js";
export const db =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
export const day = (n = 0) =>
  new Date(Date.now() + 19800000 - n * 86400000).toISOString().slice(0, 10);
export const severity = ["None", "Mild", "Moderate", "Severe", "Unsure"];
/** @type {Array<[string,string,string,string|string[],number?]>} */
export const fields = [
  ["oxygen", "Oxygen saturation", "ऑक्सीजन", "%", 100],
  ["pulse", "Heart rate", "नाड़ी", "bpm", 300],
  ["temp", "Temperature", "तापमान", "°C", 50],
  ["sys", "Systolic BP", "सिस्टोलिक", "mmHg", 350],
  ["dia", "Diastolic BP", "डायस्टोलिक", "mmHg", 250],
  ["breath", "Breathlessness", "साँस फूलना", severity],
  ["cough", "Cough", "खाँसी", severity],
  [
    "mucus",
    "Mucus colour",
    "बलगम का रंग",
    ["None", "Clear", "White", "Yellow", "Green", "Other", "Unsure"],
  ],
  [
    "quantity",
    "Mucus quantity",
    "बलगम की मात्रा",
    ["None", "Less", "Usual", "More", "Unsure"],
  ],
  [
    "change",
    "Breathing vs usual",
    "सामान्य की तुलना",
    ["Better", "Same", "Worse", "Unsure"],
  ],
  [
    "meds",
    "Medication taken",
    "दवा ली",
    ["Yes", "No", "Some", "Not prescribed"],
  ],
  ["inhaler", "Inhaler used", "इनहेलर लिया", ["Yes", "No", "Unsure"]],
  ["uses", "Rescue inhaler", "राहत इनहेलर", "times", 200],
  ["minutes", "Physical activity", "शारीरिक गतिविधि", "min", 1440],
  ["difficulty", "Activity difficulty", "गतिविधि में कठिनाई", severity],
];
export const hindi = {
  None: "नहीं",
  Mild: "हल्की",
  Moderate: "मध्यम",
  Severe: "गंभीर",
  Unsure: "पता नहीं",
  Clear: "साफ",
  White: "सफेद",
  Yellow: "पीला",
  Green: "हरा",
  Other: "अन्य",
  Less: "कम",
  Usual: "सामान्य",
  More: "अधिक",
  Better: "बेहतर",
  Same: "समान",
  Worse: "बदतर",
  Yes: "हाँ",
  No: "नहीं",
  Some: "कुछ",
  "Not prescribed": "निर्धारित नहीं",
  Patient: "मरीज़",
  Caregiver: "देखभालकर्ता",
};
export function demo() {
  const previous = JSON.parse(localStorage.phmRows || "[]");
  const rows = Array.from({ length: 14 }, (_, i) => ({
    date: day(i + 1),
    oxygen: String([95, 96, 94, 96, 97, 95, 96][i % 7]),
    pulse: String([78, 74, 82, 75, 76, 80, 74][i % 7]),
    temp: (36.5 + (i % 4) / 10).toFixed(1),
    sys: String(120 + (i % 5)),
    dia: String(78 + (i % 4)),
    breath: i % 4 === 1 ? "Moderate" : "Mild",
    cough: i < 2 ? "Moderate" : "Mild",
    mucus: "Clear",
    quantity: "Usual",
    change: "Same",
    meds: "Yes",
    inhaler: "Yes",
    uses: i < 2 ? "2" : "1",
    minutes: String(15 + (i % 5)),
    difficulty: "Mild",
    role: "Patient",
  }));
  return {
    name: "Rajesh Sharma",
    age: 62,
    role: "Patient",
    ai: true,
    consent: true,
    rows: [
      ...previous,
      ...rows.filter((r) => !previous.some((p) => r.date === p.date)),
    ],
    done: {},
    answers: {},
  };
}
export function comparison(rows) {
  return fields.map(([key, label, , unit]) => {
    const current = rows.find((r) => r.date === day())?.[key] || null;
    const yesterday = rows.find((r) => r.date === day(1))?.[key] || null;
    const prior = rows
      .filter((r) => r.date < day() && r.date >= day(7) && r[key])
      .map((r) => r[key]);
    const numeric = typeof unit === "string";
    const average =
      numeric && prior.length
        ? +(prior.reduce((a, b) => a + Number(b), 0) / prior.length).toFixed(1)
        : null;
    return {
      label,
      current,
      yesterday,
      delta:
        numeric && current && yesterday
          ? +(current - yesterday).toFixed(1)
          : null,
      average,
      count: prior.length,
      worse:
        unit === severity &&
        severity.indexOf(yesterday) >= 0 &&
        severity.indexOf(current) < 4 &&
        severity.indexOf(current) > severity.indexOf(yesterday),
    };
  });
}
export function ledger() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith("phm-cost:"))
    .map((k) => JSON.parse(localStorage[k]))
    .sort((a, b) => b.time - a.time);
}

