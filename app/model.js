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
export const fahrenheit = (c) =>
  c == null || c === "" ? c : +(Number(c) * 1.8 + 32).toFixed(1);
export const displayValue = (key, value) =>
  key === "temp" ? fahrenheit(value) : value;
export const severity = ["None", "Mild", "Moderate", "Severe", "Unsure"];
/** @type {Array<[string,string,string,string|string[],number?]>} */
export const fields = [
  ["oxygen", "Oxygen saturation", "ऑक्सीजन", "%", 100],
  ["pulse", "Heart rate", "नाड़ी", "bpm", 300],
  ["temp", "Temperature", "तापमान", "°F", 122],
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
export function comparison(rows, date = day()) {
  const dateBefore = (days) =>
    new Date(Date.parse(date) - days * 86400000).toISOString().slice(0, 10);
  return fields.map(([key, label, , unit]) => {
    const current = displayValue(
      key,
      rows.find((r) => r.date === date)?.[key] || null,
    );
    const yesterday = displayValue(
      key,
      rows.find((r) => r.date === dateBefore(1))?.[key] || null,
    );
    const prior = rows
      .filter((r) => r.date < date && r.date >= dateBefore(7) && r[key])
      .map((r) => displayValue(key, r[key]));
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
export function ledger(userId, history = []) {
  const prefix = "phm-cost:" + userId + ":";
  const reset = Number(localStorage.getItem("phm-reset:" + userId) || 0);
  const calls = new Map();
  for (const { id, created, kind, model, usage } of history || []) {
    const time = Date.parse(created);
    if (id && usage && time > reset)
      calls.set(id, { kind, model, usage, time });
  }
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix)) continue;
    try {
      const call = JSON.parse(localStorage[key]);
      if (call?.usage && call.time > reset)
        calls.set(key.slice(prefix.length), call);
    } catch {}
  }
  return Array.from(calls.values()).sort((a, b) => b.time - a.time);
}
export function sampleUsage(kind) {
  const [input_tokens, output_tokens] = [
    [768, 246],
    [168, 98],
    [1236, 391],
    [1420, 325],
  ][kind];
  return {
    kind,
    model: "Simulation",
    usage: {
      input_tokens,
      output_tokens,
      total_tokens: input_tokens + output_tokens,
    },
  };
}
