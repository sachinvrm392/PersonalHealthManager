"use client";
import { useEffect, useState } from "react";
import {
  Activity,
  House,
  Sparkles,
  ChartNoAxesCombined,
  ChevronDown,
  Wind,
  Zap,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
const day = (i = 0) =>
  new Date(Date.now() + 19800000 - i * 86400000).toISOString().slice(0, 10);
const blank = {
  date: "",
  oxygen: "",
  pulse: "",
  breath: "",
  cough: "",
  mucus: "",
  uses: "",
  notes: "",
  urgent: false,
};
type Entry = typeof blank;
const seed = () =>
  Array.from({ length: 7 }, (_, i) => ({
    ...blank,
    date: day(i + 1),
    oxygen: String(95 + (i % 3)),
    pulse: String(79 - i),
    breath: "Mild",
    cough: i < 2 ? "Moderate" : "Mild",
    mucus: "Clear",
    uses: "1",
  }));
function ledger() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith("phm-cost:"))
    .map((k) => JSON.parse(localStorage[k]))
    .sort((a, b) => b.time - a.time);
}
export default function Page() {
  const [page, P] = useState(0),
    [hi, H] = useState(false),
    [rows, R] = useState<Entry[]>([]),
    [form, F] = useState(blank),
    [cost, C] = useState<any[]>([]),
    [busy, B] = useState(false),
    [q, Q] = useState(""),
    [answers, A] = useState<Record<string, string>>({}),
    [err, E] = useState(false),
    [ready, D] = useState(false);
  const t = (a: string, b: string) => (hi ? b : a);
  function save(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      E(true);
    }
  }
  useEffect(() => {
    try {
      const records: Entry[] =
        JSON.parse(localStorage.phmRows || "null") || seed();
      R(records);
      F(records.find((x) => x.date === day()) || blank);
      C(ledger());
      H(localStorage.phmHindi === "true");
      A(JSON.parse(localStorage.phmAnswers || "{}"));
    } catch {
      E(true);
    }
    D(true);
    const sync = () => C(ledger());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = hi ? "hi" : "en";
  }, [hi]);
  const names = hi
    ? ["दैनिक विश्लेषण", "चैट", "डॉक्टर सारांश"]
    : ["Daily analysis", "Chat", "Doctor summary"];
  const totals = [0, 1, 2, 3].map((i) => {
    const list = cost.filter((c) => (i === 3 || c.kind === i) && c.usage);
    return [
      list.length,
      ...["input_tokens", "output_tokens", "total_tokens"].map((k) =>
        list.reduce((n, c) => n + c.usage[k], 0),
      ),
    ];
  });
  const levels = ["None", "Mild", "Moderate", "Severe"],
    colours = ["None", "Clear", "White", "Yellow", "Green", "Other"];
  const translate = (s: string) =>
    hi
      ? [
          "नहीं",
          "हल्की",
          "मध्यम",
          "गंभीर",
          "नहीं",
          "साफ़",
          "सफेद",
          "पीला",
          "हरा",
          "अन्य",
        ][[...levels, ...colours].indexOf(s)] || s
      : s;
  const week = Array.from(
    { length: 7 },
    (_, i) =>
      rows.find((r) => r.date === day(6 - i)) || { ...blank, date: day(6 - i) },
  );
  const today = week[6],
    prev = week[5];
  const key = (kind: number) => String(hi) + kind;
  function go(i: number) {
    P(i);
    window.scrollTo(0, 0);
  }
  function update(kind: number, value: string) {
    const next = { ...answers, [key(kind)]: value };
    A(next);
    save("phmAnswers", next);
  }
  async function ask(kind: number, data = rows) {
    if (busy) return;
    B(true);
    const info = data.filter(
      (r) => r.date >= day(kind === 2 ? 6 : 7) && r.date <= day(),
    );
    let result: any = {};
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          hi,
          data: info,
          question: kind === 1 ? q : "",
        }),
      });
      result = await response.json();
      if (response.status !== 503) {
        const item = {
          time: Date.now(),
          kind,
          model: result.model,
          usage: result.usage,
        };
        save("phm-cost:" + (result.id || crypto.randomUUID()), item);
        C(ledger());
      }
    } catch {
      E(true);
    }
    const report = info
      .map((r) =>
        [
          r.date,
          r.oxygen && r.oxygen + "%",
          r.pulse && r.pulse + " bpm",
          translate(r.breath),
          translate(r.cough),
          translate(r.mucus),
          r.uses && t("Uses ", "उपयोग ") + r.uses,
          r.notes,
        ]
          .filter(Boolean)
          .join(" · "),
      )
      .join("\n");
    const fallback =
      t("AI unavailable.", "AI उपलब्ध नहीं है।") +
      (kind === 2 ? "\n" + report : "");
    const value = (kind === 1 ? q + "\n" : "") + (result.answer || fallback);
    const next = { ...(data === rows ? answers : {}), [key(kind)]: value };
    A(next);
    save("phmAnswers", next);
    B(false);
  }
  const tabs = hi
    ? ["होम", "AI विश्लेषण", "इतिहास"]
    : ["Home", "AI insights", "History"];
  const numeric = (
    k: "oxygen" | "pulse" | "uses",
    label: string,
    max: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={k === "uses" ? 0 : 1}
        max={max}
        placeholder="—"
        value={form[k]}
        onChange={(e) => F({ ...form, [k]: e.target.value })}
      />
    </label>
  );
  if (!ready) return null;
  return (
    <>
      <header>
        <div className="wrap">
          <div className="row">
            <strong>
              <Activity /> {t("Personal Health Manager", "व्यक्तिगत स्वास्थ्य")}
            </strong>
            <button
              disabled={busy}
              onClick={() => {
                save("phmHindi", !hi);
                H(!hi);
              }}
            >
              {hi ? "English" : "हिंदी"}
            </button>
          </div>
          <details>
            <summary>
              <div className="row">
                <b>
                  <Zap /> {t("AI tokens · This browser", "AI टोकन · यह ब्राउज़र")}
                </b>
                <strong>
                  {totals[3][3].toLocaleString()} <ChevronDown />
                </strong>
              </div>
              <div className="grid3">
                {names.map((n, i) => (
                  <div key={n}>
                    {n} <b>{totals[i][3]}</b>
                  </div>
                ))}
              </div>
            </summary>
            <table>
              <tbody>
                <tr>
                  {(hi
                    ? ["कार्य", "कॉल", "इन", "आउट", "कुल"]
                    : ["Activity", "Calls", "In", "Out", "Total"]
                  ).map((n) => (
                    <th key={n}>{n}</th>
                  ))}
                </tr>
                {totals.map((v, i) => (
                  <tr key={i}>
                    <td>{names[i] || t("Total", "कुल")}</td>
                    {v.map((x, j) => (
                      <td key={j}>{x}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {cost.length > 0 && (
              <p>
                {t("Since", "से")}{" "}
                {new Date(cost.at(-1).time).toLocaleDateString()} ·{" "}
                {t("Latest", "नवीनतम")} {names[cost[0].kind]}{" "}
                {cost[0].usage?.total_tokens ?? "—"} {cost[0].model}
              </p>
            )}
            <button
              onClick={() => {
                if (
                  confirm(
                    t("Clear local counts only?", "केवल स्थानीय गणना हटाएँ?"),
                  )
                ) {
                  Object.keys(localStorage)
                    .filter((k) => k.startsWith("phm-cost:"))
                    .forEach((k) => localStorage.removeItem(k));
                  C([]);
                }
              }}
            >
              {t("Reset token display", "टोकन गणना हटाएँ")}
            </button>
          </details>
          {busy && t("Analyzing…", "विश्लेषण जारी…")}
          {cost.some((c) => !c.usage) && t(" Usage incomplete", " गणना अधूरी")}
        </div>
      </header>
      <main className="wrap">
        <div className="row small">
          {t("Demo · Fictional data only", "डेमो · केवल काल्पनिक डेटा")}
          <a href="tel:112">{t("Emergency", "आपातकाल")} 112</a>
        </div>
        {err &&
          t(
            "Network or storage error. Check saved data and totals.",
            "नेटवर्क या स्टोरेज त्रुटि। डेटा जाँचें।",
          )}
        {form.urgent && (
          <aside>
            {t("Seek emergency help now. Call", "तुरंत आपात सहायता लें। कॉल करें")}{" "}
            <a href="tel:112">112</a>
          </aside>
        )}
        <section className="hero">
          <Wind size={70} />
          <small>{day()}</small>
          <h1>{[t("Hello, Rajesh", "नमस्ते, राजेश"), tabs[1], tabs[2]][page]}</h1>
          {
            [
              t("How is your breathing today?", "आज आपकी साँस कैसी है?"),
              t("Your daily comparison", "आपकी दैनिक तुलना"),
              t("Last seven days", "पिछले सात दिन"),
            ][page]
          }
        </section>
        {page === 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = [
                { ...form, date: day() },
                ...rows.filter((r) => r.date !== day()),
              ];
              R(data);
              save("phmRows", data);
              A({});
              save("phmAnswers", {});
              go(1);
              ask(0, data);
            }}
          >
            <h2>{t("Daily check-in", "दैनिक जाँच")}</h2>
            <div className="two">
              {numeric("oxygen", t("Oxygen (%)", "ऑक्सीजन (%)"), 100)}
              {numeric("pulse", t("Pulse (bpm)", "नाड़ी (bpm)"), 300)}
            </div>
            {(["breath", "cough"] as const).map((k, i) => (
              <fieldset key={k}>
                <legend>
                  {i ? t("Cough", "खाँसी") : t("Breathlessness", "साँस फूलना")}
                </legend>
                <div className="choices">
                  {levels.map((l) => (
                    <button
                      type="button"
                      key={l}
                      aria-pressed={form[k] === l}
                      onClick={() => F({ ...form, [k]: l })}
                    >
                      {translate(l)}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="two">
              <label>
                {t("Mucus colour", "बलगम का रंग")}
                <select
                  value={form.mucus}
                  onChange={(e) => F({ ...form, mucus: e.target.value })}
                >
                  <option value="">—</option>
                  {colours.map((l) => (
                    <option key={l} value={l}>
                      {translate(l)}
                    </option>
                  ))}
                </select>
              </label>
              {numeric("uses", t("Rescue inhaler uses", "इनहेलर उपयोग"), 999)}
            </div>
            <textarea
              maxLength={500}
              placeholder={t("Additional notes (optional)", "अतिरिक्त जानकारी")}
              value={form.notes}
              onChange={(e) => F({ ...form, notes: e.target.value })}
            />
            <label className="urgent">
              <input
                type="checkbox"
                checked={form.urgent}
                onChange={(e) => F({ ...form, urgent: e.target.checked })}
              />
              {t(
                "Severe breathlessness at rest, chest pain, confusion or coughing up blood? Call 112 now.",
                "आराम में साँस की गंभीर तकलीफ, सीने में दर्द, भ्रम या खाँसी में खून? अभी 112 पर कॉल करें।",
              )}
            </label>
            <button
              className="primary"
              disabled={
                busy ||
                !(
                  form.breath ||
                  form.cough ||
                  form.oxygen ||
                  form.pulse ||
                  form.uses ||
                  form.mucus ||
                  form.notes.trim()
                )
              }
            >
              <Sparkles /> {t("Analyze my health", "मेरी जाँच का विश्लेषण करें")}
            </button>
          </form>
        )}

        {page === 1 && (
          <>
            <article>
              <h2>{t("Yesterday → Today", "बीता कल → आज")}</h2>
              {(
                ["oxygen", "pulse", "breath", "cough", "mucus", "uses"] as const
              ).map((k, i) => (
                <div className="row metric" key={k}>
                  {
                    (hi
                      ? ["ऑक्सीजन %", "नाड़ी", "साँस", "खाँसी", "बलगम", "इनहेलर"]
                      : [
                          "Oxygen %",
                          "Pulse",
                          "Breathing",
                          "Cough",
                          "Mucus",
                          "Inhaler",
                        ])[i]
                  }
                  <b>
                    {translate(prev[k]) || "—"} → {translate(today[k]) || "—"}
                  </b>
                </div>
              ))}
              <p>{answers[key(0)]}</p>
              {!rows.some((r) => r.date === day()) ? (
                <button onClick={() => go(0)}>
                  {t("Check in first", "पहले जाँच करें")}
                </button>
              ) : (
                <button disabled={busy} onClick={() => ask(0)}>
                  {t("Generate analysis", "विश्लेषण करें")}
                </button>
              )}
            </article>
            <article>
              <h2>{t("Ask AI", "AI से पूछें")}</h2>
              <textarea
                value={q}
                maxLength={400}
                onChange={(e) => Q(e.target.value)}
                placeholder={t("What changed this week?", "इस सप्ताह क्या बदला?")}
              />
              <button
                className="primary"
                disabled={busy || !q.trim()}
                onClick={() => ask(1)}
              >
                {t("Send question", "प्रश्न भेजें")}
              </button>
              <p>{answers[key(1)]}</p>
            </article>
          </>
        )}
        {page === 2 && (
          <>
            <article>
              {["oxygen", "severity"].map((k, i) => (
                <div key={k}>
                  <h2>
                    {i
                      ? t("Breathlessness", "साँस फूलना")
                      : t("Oxygen (%)", "ऑक्सीजन (%)")}
                  </h2>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart
                      data={week.map((r) => ({
                        date: r.date.slice(8),
                        oxygen: r.oxygen ? Number(r.oxygen) : null,
                        severity: r.breath ? levels.indexOf(r.breath) : null,
                      }))}
                    >
                      <XAxis dataKey="date" />
                      <YAxis
                        width={80}
                        domain={i ? [0, 3] : ["auto", "auto"]}
                        tickFormatter={(v) =>
                          i ? translate(levels[v] || "") : v
                        }
                        allowDecimals={false}
                      />
                      <Tooltip />
                      <Line dataKey={k} stroke="#008577" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))}
              {week
                .slice()
                .reverse()
                .map((r) => (
                  <details key={r.date}>
                    <summary className="row metric">
                      {r.date}
                      <b>
                        {r.oxygen ? r.oxygen + "%" : "—"} ·{" "}
                        {translate(r.breath) || "—"}
                      </b>
                    </summary>
                    {t(
                      "Pulse / Cough / Mucus / Inhaler",
                      "नाड़ी / खाँसी / बलगम / इनहेलर",
                    )}
                    <p>
                      {[r.pulse, r.cough, r.mucus, r.uses]
                        .map((v) => translate(v) || "—")
                        .join(" / ")}{" "}
                      {r.notes}
                    </p>
                  </details>
                ))}
            </article>
            <article>
              <button
                className="primary"
                disabled={busy}
                onClick={() => ask(2)}
              >
                {t("Generate doctor summary", "डॉक्टर के लिए सारांश बनाएँ")}
              </button>
              {answers[key(2)] && (
                <>
                  <p>{answers[key(2)]}</p>
                  <button
                    onClick={() =>
                      navigator.clipboard.writeText(answers[key(2)])
                    }
                  >
                    {t("Copy summary", "कॉपी करें")}
                  </button>
                </>
              )}
            </article>
          </>
        )}
        <footer>
          {t(
            "For education only. AI actions send demo entries to OpenAI when configured.",
            "केवल शिक्षा हेतु। AI के लिए डेमो डेटा OpenAI को भेजा जाता है।",
          )}
          <br />
          <button
            disabled={busy}
            onClick={() => {
              if (confirm(t("Reset demo records?", "डेमो रीसेट करें?"))) {
                save("phmRows", seed());
                save("phmAnswers", {});
                location.reload();
              }
            }}
          >
            {t("Reset demo", "डेमो रीसेट")}
          </button>
        </footer>
      </main>
      <nav>
        {[House, Sparkles, ChartNoAxesCombined].map((Icon, i) => (
          <button key={i} aria-pressed={page === i} onClick={() => go(i)}>
            <Icon />
            {tabs[i]}
          </button>
        ))}
      </nav>
    </>
  );
}
