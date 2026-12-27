"use client";
import {
  ReportPicker,
  ReportList,
  reportsBucket,
  type CheckInReport,
  type PendingReport,
} from "./CheckInReports";
import GuideContent from "./asthma-copd/GuideContent";
import { ReviewPlan, overview, explain } from "./ReviewPlan";
import { PrescriptionEditor, Upcoming } from "./Upcoming";
import ChangePassword from "./ChangePassword";
import Landing from "./Landing";
import {
  ForecastPicker,
  ReportGuidance,
  ReportNotice,
  type Forecast,
} from "./ReportGuidance";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ClipboardPlus,
  Sparkles,
  ChartNoAxesCombined,
  MessagesSquare,
  BookOpen,
  UserRound,
  HeartPulse,
  Thermometer,
  Activity,
  Droplets,
  ArrowRight,
  Zap,
  Wind,
  Globe,
  ChevronDown,
  FileText,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  ReferenceLine,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Brand, ThemeSwitch } from "./Brand";
import { HomeCare, needsCare, VitalStatus, vitalSnapshot } from "./VitalStatus";
import {
  fahrenheit,
  displayValue,
  db,
  day,
  comparison,
  fields,
  severity,
  hindi,
  ledger,
  sampleUsage,
} from "./model";

// Read-only presentation data. Never add these rows to the patient profile.
type HistoryRx = {
  source: string;
  followUp: string;
  items: {
    medicine: string;
    pattern: string;
    timing: string;
    frequency: string;
    days: number;
  }[];
};
function validRx(x: HistoryRx) {
  const field = (v: unknown) =>
    typeof v === "string" && v.trim().length > 0 && v.length <= 300;
  return (
    field(x?.source) &&
    /^\d{4}-\d{2}-\d{2}$/.test(x.followUp) &&
    Array.isArray(x.items) &&
    x.items.length > 0 &&
    x.items.length <= 50 &&
    x.items.every(
      (i) =>
        field(i?.medicine) &&
        field(i.pattern) &&
        field(i.timing) &&
        field(i.frequency) &&
        Number.isInteger(i.days) &&
        i.days > 0 &&
        i.days <= 365,
    )
  );
}
function demoReadings() {
  const earlier = Array.from({ length: 40 }, (_, i) => {
    const change = Math.round(
      1.4 * Math.sin(i * 0.45) + 0.7 * Math.cos(i * 1.8),
    );
    return [
      96 - change,
      82 + change * 4 + (i % 3),
      36.7 + change / 10,
      123 + change * 3,
      78 + change,
      change > 0 ? 2 : 1,
      change > 1 ? 2 : i % 3 ? 1 : 0,
      26 - change * 4,
    ];
  });
  return [
    ...earlier,
    [97, 78, 36.6, 120, 78, 1, 0, 30],
    [96, 82, 36.7, 124, 80, 1, 1, 27],
    [97, 77, 36.6, 119, 77, 0, 0, 32],
    [95, 85, 36.9, 126, 81, 1, 1, 23],
    [96, 80, 36.7, 122, 78, 1, 0, 29],
    [94, 89, 37, 129, 83, 2, 1, 18],
    [95, 84, 36.8, 125, 81, 1, 2, 22],
    [94, 91, 37.1, 132, 84, 2, 1, 15],
    [95, 87, 36.9, 128, 82, 1, 2, 19],
    [94, 90, 37, 130, 83, 2, 2, 16],
    [96, 81, 36.7, 123, 79, 1, 1, 25],
    [94, 89, 37.1, 130, 82, 2, 2, 16],
    [95, 85, 36.8, 126, 80, 1, 1, 21],
    [93, 96, 37.3, 135, 86, 3, 3, 10],
    [94, 91, 37.1, 131, 83, 2, 2, 14],
    [96, 83, 36.8, 125, 80, 1, 1, 22],
    [95, 86, 37, 128, 81, 2, 1, 18],
    [97, 79, 36.7, 121, 78, 1, 1, 26],
    [96, 80, 36.6, 122, 79, 1, 0, 28],
    [97, 78, 36.7, 120, 78, 1, 0, 30],
  ]
    .map(([oxygen, pulse, temp, sys, dia, breath, cough, minutes], i) => ({
      date: day(59 - i),
      oxygen,
      pulse,
      temp,
      sys,
      dia,
      breath: severity[breath],
      cough: severity[cough],
      minutes,
    }))
    .reverse();
}

export default function Manager() {
  const [reviewFiles, permitFiles] = useState(false);
  const [shareMeds, setShareMeds] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [guest, setGuest] = useState(false);
  const [demo, setDemo] = useState(false);
  const [fillGaps, setFillGaps] = useState(true);
  const [demoDays, setDemoDays] = useState(30);
  const [offset, selectOffset] = useState(0);
  const [samples, setSamples] = useState<any[]>([]);

  const [demoMetric, setDemoMetric] = useState(0);
  const [checking, setChecking] = useState(true);
  const [pendingReports, setPendingReports] = useState<PendingReport[]>([]);
  const [unlockedStep, unlock] = useState(0);
  const [aiTask, setAiTask] = useState<number | null>(null);
  const [reportDate, setReportDate] = useState(() => day());
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [limited, setLimited] = useState(false);
  const [localReply, setLocalReply] = useState(false);
  const [profile, setProfile] = useState(null),
    [user, setUser] = useState(null),
    [screen, open] = useState(0),
    [step, setStep] = useState(0),
    [form, edit] = useState<Record<string, any>>({}),
    [hi, language] = useState(false),
    [message, notify] = useState(""),
    [cost, count] = useState([]),
    [busy, loading] = useState(false),
    [range, period] = useState(7),
    [question, ask] = useState(""),
    [include, context] = useState(false),
    [file, select] = useState(null),
    [permission, allow] = useState(false),
    [uploadMode, mode] = useState(false),
    [reply, respond] = useState(""),
    [trial, days] = useState(15),
    [metric, measure] = useState(0);
  const t = (a, b) => (hi ? b : a);
  const translate = (v) => (hi ? hindi[v] || v : v);
  const menu = hi
    ? [
        "डैशबोर्ड",
        "दैनिक जाँच",
        "AI विश्लेषण",
        "इतिहास और रिपोर्ट",
        "AI से पूछें",
        "सीखें",
        "प्रोफ़ाइल",
      ]
    : [
        "Dashboard",
        "Daily check-in",
        "AI insights",
        "History & reports",
        "Ask AI",
        "Learn",
        "Profile",
      ];
  const actions = hi
    ? ["विश्लेषण", "चैट", "साप्ताहिक रिपोर्ट", "फ़ाइल"]
    : ["Analysis", "Chat", "Weekly report", "Upload"];
  const failure = t(
    "Could not save. Please retry.",
    "सहेजा नहीं गया। फिर प्रयास करें।",
  );
  useEffect(() => {
    let active = true;
    language(localStorage.phmHindi === "true");
    if (new URLSearchParams(location.search).get("guest") === "1") {
      setGuest(true);
      count([0, 1, 2, 3].map(sampleUsage));
      setUser({ id: "guest", email: "Guest · Fictional patient" });
      setProfile({
        name: "Guest",
        role: "Patient",
        age: 62,
        ai: true,
        consent: true,
        done: {},
        answers: {},
        rows: demoReadings(),
        reportHistory: [],
      });
      period(30);
      setChecking(false);
      return;
    }
    async function start() {
      const account = db && (await db.auth.getUser()).data.user;
      if (!account || !active) return;
      const { data, error } = await db.rpc("open_profile");
      if (!active) return;
      if (error) throw error;
      setUser(account);
      count(ledger(account.id, data.payload?.reportHistory));
      days(data.remaining);
      const presentation =
        new URLSearchParams(location.search).get("demo") === "1";
      {
        const result = await db
          .from("demo_history")
          .select("*")
          .order("days_ago");
        if (!active) return;
        if (result.data?.length === 60)
          setSamples(result.data.map((r) => ({ ...r, date: day(r.days_ago) })));
        else
          notify("Sample history unavailable. Showing local fictional data.");
      }
      setDemo(presentation);
      if (!presentation && !data.payload?.name) open(6);
      setProfile({
        role: "Patient",
        rows: [],
        answers: {},
        done: {},
        ...data.payload,
      });
    }
    start()
      .catch(() => {
        if (active) notify("Unable to load your account. Please try again.");
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    const subscription = db?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        active = false;
        location.replace(location.origin);
      }
    }).data.subscription;
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      subscription?.unsubscribe();
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (guest) return;
    const sync = (event: StorageEvent) => {
      if (event.key?.endsWith("-auth-token")) {
        const next = JSON.parse(event.newValue || "null")?.user?.id;
        if (next !== user?.id) location.reload();
      }
      if (user && event.key?.startsWith("phm-"))
        count(ledger(user.id, profile?.reportHistory));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [user, guest, profile]);
  useEffect(() => {
    document.documentElement.lang = hi ? "hi" : "en";
  }, [hi]);
  const [reviewing, setReviewing] = useState(false);
  const [draftRx, setDraftRx] = useState<HistoryRx | null>(null);
  if (checking)
    return (
      <div className="welcome" role="status">
        BreatheWell COPD …
      </div>
    );
  if (!user || !profile)
    return (
      <>
        {message && <p role="alert">{message}</p>}
        <Landing hi={hi} language={language} t={t} />
      </>
    );
  const rows = profile.rows;
  const today = rows.find((r) => r.date === day());
  const week = rows.filter((r) => r.date >= day(6) && r.date <= day());
  const reportEntry = rows.find((r) => r.date === reportDate);
  const stats = comparison(rows, reportDate);
  const dashboardRows = demo
    ? samples.length === 60
      ? samples
      : demoReadings()
    : rows;
  const vital = vitalSnapshot(dashboardRows, day(), day(1));
  function switchView(showDemo: boolean) {
    setDemo(showDemo);
    const url = new URL(location.href);
    if (showDemo) url.searchParams.set("demo", "1");
    else url.searchParams.delete("demo");
    window.history.replaceState(null, "", url);
    if (!showDemo && !profile.name) open(6);
  }
  const answer = (k) =>
    profile.answers[(k === 0 && screen === 2 ? reportDate : day()) + hi + k];
  const dashboardChart = screen === 0 && !demo;
  const historyDays = dashboardChart ? 7 : demo ? demoDays : range;
  const selectedOffset = Math.min(offset, historyDays - 1);
  const selectedDate = day(selectedOffset);
  const metricKey = fields[dashboardChart ? 5 : metric][0];
  const historyPoints =
    dashboardChart || screen === 3
      ? Array.from({ length: historyDays }, (_, i) => {
          const date = day(i);
          const row = dashboardRows.find((r) => r.date === date);
          const value = row?.[metricKey];
          if (value && value !== "Unsure") return { ...row, sample: demo };
          const sample = (samples.length === 60 ? samples : demoReadings())[i];
          return !demo && fillGaps
            ? { ...sample, date, sample: true }
            : { date, sample: false };
        })
      : [];
  const selected = historyPoints[selectedOffset];
  const actualCount = historyPoints.filter(
    (r) => !r.sample && r[metricKey],
  ).length;
  const mixed = !demo && fillGaps && actualCount < historyDays;
  const sampleControls = (
    <>
      {!demo && actualCount < historyDays && (
        <label>
          <input
            type="checkbox"
            checked={fillGaps}
            onChange={(e) => setFillGaps(e.target.checked)}
          />
          {t(
            "Show fictional samples for missing dates",
            "खाली तारीखों के लिए काल्पनिक माप दिखाएँ",
          )}
        </label>
      )}
      {mixed && (
        <div className="notice">
          {t(
            "Illustration only · ◆ Fictional samples · ○ Your readings. Samples are excluded from reports and AI.",
            "केवल उदाहरण · ◆ काल्पनिक माप · ○ आपके माप। रिपोर्ट और AI में काल्पनिक माप शामिल नहीं हैं।",
          )}
        </div>
      )}
    </>
  );
  const visible = dashboardRows.filter((r) => r.date >= day(historyDays - 1));
  function go(n) {
    permitFiles(false);
    setNavOpen(false);
    setShareMeds(false);
    if (busy) return;
    notify("");
    if (n !== 0 && n !== 3 && n !== 8 && demo) {
      switchView(false);
      if (!profile.name) return;
    }
    if (n === 1) {
      edit(today || {});
      setPendingReports([]);
      setStep(0);
      unlock(0);
    }
    if (n === 2) setReportDate(day());
    open(n);
    window.scrollTo(0, 0);
  }
  async function persist(next) {
    if (guest) {
      setProfile(next);
      return next;
    }
    try {
      const result = await db.rpc("write_profile", {
        payload: next,
        expected: next.version || 0,
      });
      if (result.error?.code === "P0001") {
        notify(
          t(
            "Your account changed or the trial ended. Refresh before editing again.",
            "खाता बदल गया है या परीक्षण समाप्त हुआ। पेज रीफ़्रेश करें।",
          ),
        );
        return null;
      }
      if (result.error) throw result.error;
      next = { ...next, version: result.data };

      setProfile(next);
      return next;
    } catch {
      notify(failure);
      return null;
    }
  }

  function requestError(status: number, reason?: string) {
    if (reason === "configuration")
      return t(
        "AI setup is incomplete. The app owner needs to check the OpenAI key and model.",
        "AI सेटअप अधूरा है। ऐप मालिक OpenAI कुंजी और मॉडल जाँचें।",
      );
    if (status === 401)
      return t(
        "Your session expired. Sign in again.",
        "सत्र समाप्त हुआ। फिर से साइन इन करें।",
      );
    if (status === 429)
      return t(
        "Too many AI requests. Try again in a minute.",
        "एक मिनट बाद फिर प्रयास करें।",
      );
    if (status === 413)
      return t(
        "This upload is too large for the server. Try a smaller file.",
        "फ़ाइल बहुत बड़ी है। छोटी फ़ाइल चुनें।",
      );
    if (reason === "file")
      return t(
        "Use a readable PDF, JPG or PNG up to 5 MB.",
        "5 MB तक की साफ़ PDF, JPG या PNG चुनें।",
      );
    if (status === 400)
      return t(
        "The submitted information could not be processed. Check the fields and shorten long notes.",
        "जानकारी जाँचें और लंबे नोट छोटे करें।",
      );
    return t(
      "The AI service did not return an answer. Please retry.",
      "AI सेवा से उत्तर नहीं मिला। फिर प्रयास करें।",
    );
  }
  function recordedSummary(rows = profile.rows, date = day()) {
    const stats = comparison(rows, date);
    const today = rows.find((r) => r.date === date);
    const changes = stats.flatMap(({ current, yesterday, delta }, i) => {
      if (!current || !yesterday || current === yesterday) return [];
      const [, en, local, unit] = fields[i];
      return [
        t(en, local) +
          ": " +
          translate(yesterday) +
          " → " +
          translate(current) +
          (typeof unit === "string" ? " " + unit : ""),
      ];
    });
    if (changes.length)
      return (
        t("Recorded changes since yesterday", "कल से दर्ज बदलाव") +
        "\n" +
        changes.join("\n")
      );
    if (today && !stats.some((s) => s.yesterday))
      return [
        t(
          "Selected check-in · No record for the previous day",
          "आज की जाँच · कल की जाँच उपलब्ध नहीं",
        ),
        ...fields
          .filter(([key]) => today[key])
          .map(
            ([key, en, local, unit]) =>
              t(en, local) +
              " · " +
              translate(displayValue(key, today[key])) +
              (typeof unit === "string" ? " " + unit : ""),
          ),
      ].join("\n");
    return stats.some((s) => s.current && s.yesterday)
      ? t(
          "Matching readings are unchanged from yesterday.",
          "कल के समान मापों में बदलाव नहीं है।",
        )
      : t(
          "No matching readings from yesterday to compare.",
          "कल से तुलना के लिए समान माप उपलब्ध नहीं हैं।",
        );
  }

  function weeklySummary(records) {
    const days = records
      .filter((r) => r.date >= day(6) && r.date <= day())
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!days.length)
      return t("No check-ins this week.", "इस सप्ताह कोई जाँच नहीं है।");
    const lines = [
      t("Calculated from", "गणना के लिए दर्ज दिन") +
        " " +
        days.length +
        "/7 " +
        t("days", "दिन"),
    ];
    for (const [key, en, local, unit] of fields) {
      const recorded = days.filter(
        (r) =>
          r[key] !== undefined &&
          r[key] !== null &&
          r[key] !== "" &&
          r[key] !== "Unsure",
      );
      if (!recorded.length) continue;
      const show = (r) =>
        r.date.slice(5) +
        " · " +
        translate(displayValue(key, r[key])) +
        (typeof unit === "string" ? " " + unit : "");
      const first = show(recorded[0]);
      const last = recorded.length > 1 ? " → " + show(recorded.at(-1)) : "";
      lines.push(t(en, local) + " — " + first + last);
    }
    return lines.join("\n");
  }
  function offlineQuestion() {
    const q = question
      .trim()
      .toLowerCase()
      .replace(/[?？]+$/, "")
      .trim();
    if (["what is copd", "copd क्या है", "copd"].includes(q))
      return t(
        "COPD stands for chronic obstructive pulmonary disease. Damage to the lungs or airways can restrict airflow and make breathing harder.",
        "COPD फेफड़ों की एक दीर्घकालिक बीमारी है। फेफड़ों या श्वास नलियों में क्षति से हवा का प्रवाह कम हो सकता है और साँस लेना कठिन हो सकता है।",
      );
    if (
      [
        "what does spo₂ mean",
        "what does spo2 mean",
        "ऑक्सीजन स्तर क्या है",
        "spo2",
        "spo₂",
      ].includes(q)
    )
      return t(
        "SpO₂ is a pulse oximeter’s estimate of blood oxygen saturation, shown as a percentage.",
        "SpO₂ पल्स ऑक्सीमीटर से मापी गई खून में ऑक्सीजन संतृप्ति का अनुमान है, जो प्रतिशत में दिखता है।",
      );
    if (["what should i ask my doctor", "डॉक्टर से क्या पूछूँ"].includes(q))
      return t(
        "Which changes should I track? When should I call you? Can we review my written COPD plan together?",
        "मुझे कौन से बदलाव दर्ज करने चाहिए? आपको कब फ़ोन करूँ? क्या हम मेरी लिखित COPD योजना देख सकते हैं?",
      );
    if (["what changed this week", "इस सप्ताह क्या बदला"].includes(q))
      return include
        ? weeklySummary(rows)
        : t(
            "Select Include recent records and notes, then send again to compare this week’s entries on this device.",
            "स्थानीय तुलना के लिए हाल के रिकॉर्ड शामिल करें और फिर से भेजें।",
          );
    return t(
      guest
        ? "Select a suggested question to try a sample response."
        : "Custom answers require OpenAI credits. Choose a suggested question for a built-in answer.",
      "अपने प्रश्न के लिए OpenAI क्रेडिट चाहिए। उपलब्ध उत्तर के लिए सुझाया गया सवाल चुनें।",
    );
  }
  function useFallback(kind) {
    setLimited(true);
    if (kind === 1) {
      setLocalReply(true);
      respond(offlineQuestion());
    }
    if (kind === 3)
      notify(
        t(
          "Report reading requires OpenAI credits. Your file was not analyzed.",
          "रिपोर्ट पढ़ने के लिए OpenAI क्रेडिट चाहिए। फ़ाइल का विश्लेषण नहीं हुआ।",
        ),
      );
  }

  async function analyze(
    kind,
    current = profile,
    date = day(),
    attached: string[] = [],
  ) {
    if (busy || !current.ai || !trial) return;
    permitFiles(false);
    notify("");
    setShareMeds(false);
    respond("");
    setLocalReply(false);
    loading(true);
    const selected = current.rows.find((r) => r.date === date);
    const timed = kind === 0 && selected && !needsCare(selected, true);
    const deadline = performance.now() + 20000;
    const finishReview = async () => {
      if (timed)
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(0, deadline - performance.now())),
        );
    };
    if (kind === 0) setReviewing(true);
    try {
      if (guest) {
        const result =
          t("Guest demo · Local example", "अतिथि डेमो · स्थानीय उदाहरण") +
          "\n" +
          (kind === 0
            ? overview(current.rows, date, t) +
              "\n\n" +
              (selected &&
              (needsCare(selected, true) || selected.change === "Worse")
                ? t(
                    "Guidance · Review the warning and follow your written action plan. Contact your care team.",
                    "सलाह · चेतावनी देखें और अपनी कार्य योजना के अनुसार डॉक्टर से संपर्क करें।",
                  )
                : t(
                    "Guidance · Track changes in breathing, activity and rescue inhaler use for your next visit.",
                    "सलाह · अगली मुलाकात के लिए साँस, गतिविधि और राहत इनहेलर का उपयोग दर्ज करें।",
                  )) +
              "\n\n" +
              t(
                "Precautions · Avoid smoke and follow your prescribed plan. Do not change doses based on this summary.",
                "सावधानी · धुएँ से बचें। इस सारांश के आधार पर खुराक न बदलें।",
              ) +
              "\n\n" +
              t(
                "Investigations to discuss · Ask whether your last spirometry result is available and whether follow-up testing is needed.",
                "जाँच · डॉक्टर से पिछली स्पाइरोमेट्री और दोबारा जाँच की ज़रूरत पर चर्चा करें।",
              )
            : kind === 2
              ? weeklySummary(
                  current.rows.filter(
                    (r) => r.date >= day(6) && r.date <= day(),
                  ),
                )
              : kind === 3
                ? t(
                    "Sample spirometry · FEV₁ 1.8 L measures the volume exhaled in the first second. Ask your clinician how it compares with prior results.",
                    "उदाहरण · FEV₁ 1.8 लीटर। यह पहले सेकंड में निकली हवा की मात्रा है।",
                  )
                : offlineQuestion());
        const entry = {
          id: crypto.randomUUID(),
          date,
          created: new Date().toISOString(),
          kind,
          question: kind === 1 ? question : undefined,
          answer: result,
          readings: [],
        };
        await finishReview();
        await persist({
          ...current,
          answers: { ...current.answers, [date + hi + kind]: result },
          reportHistory: [entry, ...current.reportHistory],
        });
        count((previous) => [sampleUsage(kind), ...previous]);
        if (kind === 1 || kind === 3) {
          respond(result);
          setLocalReply(true);
        }
        return;
      }
      let upload;
      if (kind === 3) {
        if (
          !permission ||
          !file ||
          file.size > 5242880 ||
          !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
        )
          return notify(requestError(422, "file"));
        upload = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      const start = new Date(Date.parse(date) - (kind === 2 ? 6 : 7) * 86400000)
        .toISOString()
        .slice(0, 10);
      const data =
        kind === 3 || (kind === 1 && !include)
          ? []
          : current.rows
              .filter((r) => r.date >= start && r.date <= date)
              .map(({ role, reports, doseLog, ...rest }) => rest);
      const token = (await db.auth.getSession()).data.session?.access_token;
      if (!token) {
        location.reload();
        return;
      }
      setAiTask(kind);
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kind,
          data,
          question: kind === 1 ? question : "",
          hi,
          upload,
          version: current.version || 0,
          forecast: kind === 0 || kind === 2 ? forecast : null,
          ...(kind === 0 ? { reportDate: date, attached } : {}),
        }),
      });
      const result = await response.json().catch(() => ({}));
      setAiTask(null);
      if (result.reason === "quota") {
        useFallback(kind);
        return;
      }
      if (response.ok && result.answer) await finishReview();
      if (result.saved) setProfile(result.saved.profile);
      if (result.id) {
        localStorage.setItem(
          "phm-cost:" + user.id + ":" + result.id,
          JSON.stringify({
            kind,
            time: Date.now(),
            usage: result.usage,
            model: result.model,
          }),
        );
        count(
          ledger(
            user.id,
            result.saved?.profile?.reportHistory ?? current.reportHistory,
          ),
        );
      }

      if (result.reason === "storage")
        return notify(
          t(
            "AI output could not be saved. Refresh and check History & reports before retrying.",
            "AI उत्तर सहेजा नहीं गया। रीफ़्रेश करके इतिहास देखें।",
          ),
        );
      if (result.saved?.concurrent)
        return notify(
          t(
            "Your records changed. The response is saved in History & reports. Review the latest readings before generating again.",
            "रिकॉर्ड बदल गए हैं। उत्तर इतिहास में सहेजा गया है।",
          ),
        );
      if (!response.ok || !result.answer || !result.saved) {
        notify(requestError(response.status, result.reason));
        return;
      }
      setLimited(false);
      if (kind === 1 || kind === 3) respond(result.answer);
    } catch {
      notify(
        t(
          "Could not reach the app server. Check your connection and retry.",
          "सर्वर से संपर्क नहीं हुआ। कनेक्शन जाँचें और फिर प्रयास करें।",
        ),
      );
    } finally {
      setAiTask(null);
      setReviewing(false);
      loading(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (step === 0 && form.sys && form.dia && +form.sys <= +form.dia) {
      notify(t("Check blood pressure values", "रक्तचाप जाँचें"));
      return;
    }
    notify("");
    if (step < 4) {
      unlock(Math.max(unlockedStep, step + 1));
      setStep(step + 1);
      return;
    }

    const existing: CheckInReport[] = form.reports || [];
    const hasReadings =
      fields.some(([key]) => form[key] && form[key] !== "Unsure") ||
      form.urgent ||
      form.doseLog?.trim();
    if (
      !hasReadings &&
      !form.notes?.trim() &&
      !existing.length &&
      !pendingReports.length
    ) {
      notify(
        t(
          "Add a reading, symptom, note or report first.",
          "पहले कोई माप, लक्षण, नोट या रिपोर्ट जोड़ें।",
        ),
      );
      return;
    }
    loading(true);
    const uploaded: CheckInReport[] = [];
    let saved;
    const removeFiles = (ids: string[]) =>
      !guest && ids.length
        ? reportsBucket().remove(ids)
        : Promise.resolve({ error: null });
    try {
      for (const report of pendingReports) {
        if (guest) {
          const { file, ...metadata } = report;
          uploaded.push({ ...metadata, localFile: file });
          continue;
        }
        const path = user.id + "/" + report.id;
        const { error } = await reportsBucket().upload(path, report.file, {
          contentType: report.file.type,
          upsert: false,
        });
        if (error) throw error;
        uploaded.push({
          id: path,
          name: report.name,
          category: report.category,
        });
      }
      saved = await persist({
        ...profile,
        rows: [
          {
            ...form,
            date: day(),
            role: profile.role,
            reports: [...existing, ...uploaded],
          },
          ...rows.filter((r) => r.date !== day()),
        ],
        reportHistory: [
          {
            id: crypto.randomUUID(),
            kind: 4,
            date: day(),
            created: new Date().toISOString(),
            hi,
            forecast,
            readings: [
              { ...form, date: day(), reports: [...existing, ...uploaded] },
            ],
            answer: recordedSummary(
              [
                { ...form, date: day() },
                ...rows.filter((r) => r.date !== day()),
              ],
              day(),
            ),
          },
          ...(profile.reportHistory || []),
        ],
        answers: Object.fromEntries(
          Object.entries(profile.answers).filter(
            ([key]) => !key.startsWith(day()),
          ),
        ),
      });
      if (!saved) {
        await removeFiles(uploaded.map((report) => report.id));
        return;
      }
      setPendingReports([]);
      const removed = (today?.reports || []).filter(
        (report) => !existing.some((current) => current.id === report.id),
      );
      const { error } = await removeFiles(removed.map((report) => report.id));
      go(2);
      if (error) {
        notify(
          t(
            "Check-in saved. A removed file could not be deleted from storage.",
            "जाँच सहेजी गई। हटाई गई एक फ़ाइल स्टोरेज से नहीं हट सकी।",
          ),
        );
        return;
      }
      if (hasReadings || form.notes?.trim()) await analyze(0, saved);
    } catch {
      if (!saved) await removeFiles(uploaded.map((report) => report.id));
      notify(
        t(
          "Could not finish saving the reports. Check your connection and try again.",
          "रिपोर्ट सहेजी नहीं जा सकी। कनेक्शन जाँचें और फिर प्रयास करें।",
        ),
      );
    } finally {
      loading(false);
    }
  }
  function reportActions() {
    async function share() {
      const sections = [
        ...document.querySelectorAll<HTMLElement>("#print [data-report-text]"),
      ];
      const summary = sections
        .map((section) => {
          const copy = section.cloneNode(true) as HTMLElement;
          copy
            .querySelectorAll("button, .report-controls")
            .forEach((control) => control.remove());
          // Read the rendered text so the shared report keeps its headings and line breaks.
          copy.style.position = "fixed";
          copy.style.left = "-10000px";
          document.body.appendChild(copy);
          try {
            return copy.innerText.trim();
          } finally {
            copy.remove();
          }
        })
        .join("\n\n");
      try {
        await navigator.clipboard.writeText(summary);
        notify(
          t(
            "Report copied. Paste it to share with someone you trust.",
            "रिपोर्ट कॉपी हो गई। भरोसेमंद व्यक्ति के साथ साझा करें।",
          ),
        );
      } catch {
        notify(
          t(
            "Could not copy. Use Print / Save PDF instead.",
            "कॉपी नहीं हुई। प्रिंट / PDF का उपयोग करें।",
          ),
        );
      }
    }
    return (
      <div className="report-controls report-actions">
        <button
          type="button"
          className="primary"
          disabled={busy}
          onClick={() => window.print()}
        >
          {t("Print / Save PDF", "प्रिंट / PDF")}
        </button>
        <button type="button" disabled={busy} onClick={share}>
          {t("Copy report to share", "साझा करने के लिए कॉपी करें")}
        </button>
      </div>
    );
  }
  function chart(index, length = 7, source = rows) {
    const [name, label, local, unit] = fields[index];
    const points = Array.from({ length }, (_, i) => {
      const date = day(length - i - 1),
        row = source.find((r) => r.date === date),
        val = row?.[name];
      return {
        date: date.slice(5),
        sample: !!row?.sample,
        value:
          !val || val === "Unsure"
            ? null
            : typeof unit === "string"
              ? +val
              : severity.indexOf(val),
      };
    });
    const format = (v) =>
      typeof unit === "string" ? v : translate(severity[v]);
    return (
      <ResponsiveContainer width="100%" height={210}>
        <AreaChart
          data={points}
          onClick={(state) => {
            const index = Number(state.activeTooltipIndex);
            if (
              screen === 3 &&
              Number.isInteger(index) &&
              index >= 0 &&
              index < length
            )
              selectOffset(length - 1 - index);
          }}
          margin={{ top: 12, right: 20, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id={"tint" + index} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#08aca3" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#08aca3" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 5" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} />
          <YAxis
            width={80}
            tickFormatter={format}
            allowDecimals={false}
            domain={typeof unit === "string" ? ["auto", "auto"] : [0, 3]}
            axisLine={false}
            tickLine={false}
          />
          {demo && screen === 3 && (
            <ReferenceLine
              x={day(6).slice(5)}
              stroke="#b45309"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
          )}
          {screen === 3 && (
            <ReferenceLine
              x={selectedDate.slice(5)}
              stroke="#0d9488"
              strokeWidth={2}
            />
          )}
          <Tooltip
            formatter={(v, _, item) => [
              format(v),
              item.payload?.sample
                ? t("Fictional sample", "काल्पनिक माप")
                : t(label, local),
            ]}
          />
          <Area
            type="linear"
            dataKey="value"
            fill={"url(#tint" + index + ")"}
            stroke="#00877e"
            strokeWidth={3}
            strokeDasharray={
              source === historyPoints && mixed ? "5 4" : undefined
            }
            dot={
              source === historyPoints
                ? (props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload.value == null) return <g key={payload.date} />;
                    return payload.sample ? (
                      <path
                        key={payload.date}
                        data-origin="sample"
                        d={"M" + cx + " " + (cy - 5) + "l5 5 -5 5 -5 -5Z"}
                        fill="#fbbf24"
                        stroke="#854d0e"
                      />
                    ) : (
                      <circle
                        key={payload.date}
                        data-origin="recorded"
                        cx={cx}
                        cy={cy}
                        r={4}
                        fill="#fff"
                        stroke="#00877e"
                        strokeWidth={2}
                      />
                    );
                  }
                : { r: 4, fill: "#fff", strokeWidth: 2 }
            }
          />
        </AreaChart>
      </ResponsiveContainer>
    );
  }
  function detail(row, showReports = true) {
    return (
      <div className="details">
        {fields
          .filter(([k]) => row[k])
          .map(([k, a, b, u]) => (
            <div key={k}>
              {t(a, b)}{" "}
              <b>
                {translate(displayValue(k, row[k]))}{" "}
                {typeof u === "string" ? u : ""}
              </b>
            </div>
          ))}
        <p>
          {translate(row.role)} {row.notes}
        </p>
        {showReports && <ReportList t={t} reports={row.reports} />}
      </div>
    );
  }
  const launch = (
    <button className="primary" disabled={!trial || busy} onClick={() => go(1)}>
      {today
        ? t("Edit today’s check-in", "आज की जाँच बदलें")
        : t("Start daily check-in", "दैनिक जाँच शुरू करें")}{" "}
      <ArrowRight />
    </button>
  );
  const steps = hi
    ? ["माप", "लक्षण", "गतिविधि", "रिपोर्ट", "समीक्षा"]
    : ["Vital signs", "Symptoms", "Daily activity", "Reports", "Review"];
  const sum = (items) =>
    items.reduce((n, c) => n + (c.usage?.total_tokens || 0), 0);
  const aiEnabled = profile.ai && trial > 0;
  const privacy = guest
    ? t("Use local demo summaries", "स्थानीय डेमो सारांश इस्तेमाल करें")
    : t(
        "Allow OpenAI to process my check-in data and notes. Questions and AI answers are saved in my account.",
        "OpenAI को जाँच और नोट भेजने की अनुमति। सवाल और AI उत्तर खाते में सहेजे जाएँगे।",
      );
  const toggle = (
    <button
      onClick={() => {
        localStorage.phmHindi = JSON.stringify(!hi);
        language(!hi);
        respond("");
      }}
    >
      <Globe /> {hi ? "English" : "हिंदी"}
    </button>
  );
  function medicationList(exportable = false) {
    const records: HistoryRx[] =
      guest || demo ? [] : profile.historicalRx || [];
    const list = demo ? "" : profile.medications?.trim();
    return (
      <div className="medicationList">
        <h3>{t("Medication review", "दवाओं की समीक्षा")}</h3>
        {!guest && !demo && (
          <>
            {records.length > 0 && exportable && (
              <label className="report-controls">
                <input
                  type="checkbox"
                  checked={shareMeds}
                  onChange={(e) => setShareMeds(e.target.checked)}
                />
                {t(
                  "Include medication history, list, schedule and dose notes in PDF and shared copy",
                  "PDF और साझा प्रति में दवा इतिहास, सूची और खुराक जोड़ें",
                )}
              </label>
            )}
            {[...records, ...(draftRx ? [draftRx] : [])].map((rx, index) => (
              <section
                key={index}
                className={
                  rx === draftRx || (exportable && !shareMeds)
                    ? "report-controls"
                    : ""
                }
              >
                <h4>
                  {rx === draftRx
                    ? t("Preview · Unsaved", "पूर्वावलोकन")
                    : t("Historical prescription", "पुराना पर्चा")}{" "}
                  · {rx.source}
                </h4>
                <p>
                  {t("Follow-up on original", "मूल पर्चे पर फ़ॉलो-अप")} ·{" "}
                  {rx.followUp}
                </p>
                <strong>
                  {t(
                    "For review only. Start date unknown. Do not restart from this record.",
                    "केवल समीक्षा हेतु। आरंभ तिथि अज्ञात। इससे दवा दोबारा शुरू न करें।",
                  )}
                </strong>
                {rx.items.map((item, i) => (
                  <div className="rxLine" key={i}>
                    <b>
                      {i + 1}. {item.medicine}
                    </b>
                    <div>
                      {t("Recorded pattern", "दर्ज खुराक")} · {item.pattern} ·{" "}
                      {item.frequency} · {item.days} {t("days", "दिन")}
                    </div>
                    {item.timing}
                  </div>
                ))}
              </section>
            ))}
            {screen === 2 && (
              <div className="report-controls">
                {draftRx ? (
                  <>
                    <button
                      disabled={busy}
                      onClick={async () => {
                        loading(true);
                        try {
                          if (
                            await persist({
                              ...profile,
                              historicalRx: [...records, draftRx],
                            })
                          ) {
                            setDraftRx(null);
                            notify(
                              t("Prescription history saved", "पर्चा सहेजा गया"),
                            );
                          }
                        } finally {
                          loading(false);
                        }
                      }}
                    >
                      {t("Save history to", "इतिहास सहेजें")} {user.email}
                    </button>
                    <button disabled={busy} onClick={() => setDraftRx(null)}>
                      {t("Cancel", "रद्द करें")}
                    </button>
                  </>
                ) : (
                  <label>
                    {t(
                      "Import prescription history (.json)",
                      "पुराना पर्चा जोड़ें (.json)",
                    )}
                    <input
                      type="file"
                      accept=".json"
                      disabled={busy}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          if (file.size > 80000) throw Error();
                          const rx = JSON.parse(await file.text());
                          if (!validRx(rx)) throw Error();
                          if (
                            records.some(
                              (r) =>
                                r.source === rx.source &&
                                r.followUp === rx.followUp,
                            )
                          )
                            return notify(t("Already saved", "पहले से सहेजा गया"));
                          setDraftRx({
                            source: rx.source,
                            followUp: rx.followUp,
                            items: rx.items.map(
                              ({
                                medicine,
                                pattern,
                                timing,
                                frequency,
                                days,
                              }) => ({
                                medicine,
                                pattern,
                                timing,
                                frequency,
                                days,
                              }),
                            ),
                          });
                        } catch {
                          notify(
                            t(
                              "Choose a valid medication history JSON file.",
                              "सही JSON फ़ाइल चुनें",
                            ),
                          );
                        }
                      }}
                    />
                  </label>
                )}
              </div>
            )}
          </>
        )}
        {list ? (
          <>
            <div className={exportable && !shareMeds ? "report-controls" : ""}>
              <small>
                {t(
                  "Patient-entered profile as of",
                  "प्रोफ़ाइल में स्वयं दर्ज सूची दिनांक",
                )}{" "}
                {day()} · {t("Unverified", "असत्यापित")}
              </small>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {list}
              </p>
            </div>
            {exportable && !records.length && (
              <label className="report-controls">
                <input
                  type="checkbox"
                  checked={shareMeds}
                  onChange={(e) => setShareMeds(e.target.checked)}
                />
                {t(
                  "Include my medication list, schedule and dose notes in the PDF and shared copy",
                  "PDF और साझा प्रति में मेरी दवाओं की सूची जोड़ें",
                )}
              </label>
            )}
          </>
        ) : (
          !records.length && (
            <p>
              {t(
                "No medication notes entered. Use your clinician’s written plan.",
                "दवाएँ दर्ज नहीं हैं। डॉक्टर से दवाओं की लिखित योजना लें।",
              )}
            </p>
          )
        )}
        <p>
          {t(
            "This report is not a prescription. Check your current prescription with your doctor or pharmacist before making changes. Ask which inhaler is for daily use and which is for sudden symptoms.",
            "यह रिपोर्ट दवा का पर्चा नहीं है। बदलाव से पहले डॉक्टर या फार्मासिस्ट से पर्चा जाँचें। पूछें कि कौन सा इनहेलर रोज़ के लिए और कौन सा अचानक लक्षणों के लिए है।",
          )}
        </p>
        {!demo && (screen === 0 || (exportable && screen !== 4)) && (
          <Upcoming
            t={t}
            items={profile.prescribedSchedule}
            share={shareMeds}
            setShare={setShareMeds}
            exportable={exportable}
          />
        )}
        {!demo && (
          <button className="report-controls" onClick={() => go(6)}>
            {t("Update medications in Profile", "प्रोफ़ाइल में दवाएँ अपडेट करें")} →
          </button>
        )}
      </div>
    );
  }
  const plan = (
    <article>
      <h3>
        <FileText />
        {t("My doctor’s action plan", "डॉक्टर की योजना")}
      </h3>
      <p>
        {profile.plan ||
          t(
            "Ask your doctor for a written plan and add it in Profile.",
            "लिखित योजना डॉक्टर से लें और प्रोफ़ाइल में जोड़ें।",
          )}
      </p>
      <button onClick={() => go(6)}>{menu[6]} →</button>
    </article>
  );
  return (
    <>
      <aside className={navOpen ? "expanded" : ""}>
        <div className="brand">
          <Brand />
          <button
            type="button"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(!navOpen)}
          >
            {navOpen ? t("Close", "बंद करें") : t("Menu", "मेन्यू")} <ChevronDown />
          </button>
        </div>
        {menu.map((m, i) => {
          const Icon = [
            LayoutDashboard,
            ClipboardPlus,
            Sparkles,
            ChartNoAxesCombined,
            MessagesSquare,
            BookOpen,
            UserRound,
          ][i];
          return (
            <button
              disabled={busy || (user && !profile.name)}
              key={i}
              aria-current={screen === i}
              onClick={() => go(i)}
            >
              <Icon />
              {m}
            </button>
          );
        })}
        <button
          disabled={busy}
          aria-current={screen === 8}
          onClick={() => go(8)}
        >
          <BookOpen />
          {t("Asthma & COPD", "अस्थमा और सीओपीडी")}
        </button>
        <div className="bottom">
          <button onClick={() => go(7)}>{profile.name || user.email}</button>
        </div>
      </aside>
      <header>
        <details>
          <summary>
            <Zap />{" "}
            <strong>
              {sum(cost).toLocaleString()}{" "}
              {guest
                ? t("simulated tokens", "नमूना टोकन")
                : t("AI tokens", "AI टोकन")}
            </strong>
            {actions.map((a, i) => (
              <span key={a}>
                {a} <b>{sum(cost.filter((c) => c.kind === i))}</b>
              </span>
            ))}
            <ChevronDown />
          </summary>
          <article>
            {t(
              guest
                ? "Simulated · No API charges · Calls / Input / Output / Total"
                : "Calls / Input / Output / Total",
              guest
                ? "नमूना · कोई API खर्च नहीं · कॉल / इन / आउट / कुल"
                : "कॉल / इन / आउट / कुल",
            )}
            {[...actions, t("Total", "कुल")].map((a, i) => {
              const list = cost.filter(
                (c) => c.usage && (i === 4 || c.kind === i),
              );
              return (
                <div className="row" key={i}>
                  {a}
                  <b>
                    {[
                      list.length,
                      ...["input_tokens", "output_tokens", "total_tokens"].map(
                        (k) => list.reduce((n, c) => n + c.usage[k], 0),
                      ),
                    ].join(" / ")}
                  </b>
                </div>
              );
            })}
            {Array.from(
              new Set<string>(cost.map((c) => c.model).filter(Boolean)),
            ).map((model) => (
              <div key={model} className="row">
                <span>{model}</span>
                <b>{sum(cost.filter((c) => c.model === model))}</b>
              </div>
            ))}
            {cost.length > 0 && (
              <small>
                {cost[0].model} · {actions[cost[0].kind]}{" "}
                {cost[0].usage?.total_tokens || "—"}
              </small>
            )}
            <button
              onClick={() => {
                if (confirm(t("Clear local counts?", "गणना हटाएँ?"))) {
                  if (guest) {
                    count([]);
                    return;
                  }
                  localStorage.setItem(
                    "phm-reset:" + user.id,
                    String(Date.now()),
                  );
                  Object.keys(localStorage)
                    .filter((k) => k.startsWith("phm-cost:" + user.id + ":"))
                    .forEach((k) => localStorage.removeItem(k));
                  count([]);
                }
              }}
            >
              {t("Reset counter", "गणना हटाएँ")}
            </button>
          </article>
        </details>
        <ThemeSwitch hi={hi} />
        {toggle}
        <button
          disabled={busy}
          onClick={async () => {
            if (guest) {
              location.replace("/");
              return;
            }
            await db.auth.signOut({ scope: "local" });
          }}
        >
          {guest ? t("Exit guest", "डेमो बंद करें") : t("Sign out", "बाहर निकलें")}
        </button>
      </header>
      <main>
        <div className="row">
          <div>
            <small>{day()}</small>
            <h1>
              {screen === 0
                ? demo
                  ? t("Demo patient · Rajesh Sharma", "डेमो रोगी · राजेश शर्मा")
                  : t("Hello, ", "नमस्ते, ") + profile.name
                : screen === 8
                  ? t("Asthma & COPD", "अस्थमा और सीओपीडी")
                  : menu[screen] || "BreatheWell COPD"}
            </h1>
          </div>
          {screen === 0 ? (
            <div>
              {demo ? (
                <button onClick={() => switchView(false)}>
                  {t("View my dashboard", "मेरा डैशबोर्ड देखें")}
                </button>
              ) : (
                launch
              )}
            </div>
          ) : null}
        </div>
        {(form.urgent || today?.urgent) && (
          <div className="alert">
            {t("Seek emergency help now.", "तुरंत आपात सहायता लें।")}
          </div>
        )}
        {!trial && (
          <article>
            {t(
              "Trial ended. Upgrades and payments are not yet available.",
              "परीक्षण समाप्त। भुगतान अभी उपलब्ध नहीं है।",
            )}
          </article>
        )}
        {limited && [2, 3, 4].includes(screen) && (
          <div className="row" role="status">
            <small>
              {t(
                "OpenAI credits were unavailable on the last request. The next request will try OpenAI again.",
                "पिछले अनुरोध पर OpenAI क्रेडिट उपलब्ध नहीं थे। अगले अनुरोध पर OpenAI फिर आज़माया जाएगा।",
              )}
            </small>
          </div>
        )}
        {(message || (busy && !reviewing)) && (
          <div className="notice" role="status">
            {aiTask !== null ? (
              <>
                <span className="ai-spinner" aria-hidden="true" />
                {
                  [
                    t(
                      "OpenAI is processing your check-in and preparing the daily report…",
                      "OpenAI आपकी जाँच से दैनिक रिपोर्ट बना रहा है…",
                    ),
                    t(
                      "OpenAI is processing your question…",
                      "OpenAI आपके सवाल पर काम कर रहा है…",
                    ),
                    t(
                      "OpenAI is preparing your weekly report…",
                      "OpenAI आपकी साप्ताहिक रिपोर्ट बना रहा है…",
                    ),
                    t(
                      "OpenAI is processing your uploaded report…",
                      "OpenAI आपकी अपलोड की गई रिपोर्ट पर काम कर रहा है…",
                    ),
                  ][aiTask]
                }
              </>
            ) : busy ? (
              t("Saving or preparing…", "सहेजने या तैयार करने की प्रक्रिया जारी है…")
            ) : (
              message
            )}
          </div>
        )}
        {screen === 0 && (
          <>
            {demo && (
              <article className="demoBanner row">
                <div>
                  <strong>
                    {t(
                      "Hackathon demo · Fictional readings",
                      "हैकाथॉन डेमो · काल्पनिक रिकॉर्ड",
                    )}
                  </strong>
                  <div>
                    {t(
                      "60 daily check-ins · Separate from your health record",
                      "60 दैनिक जाँच · आपके स्वास्थ्य रिकॉर्ड से अलग",
                    )}
                  </div>
                </div>
                <b>
                  {t("Stable trend · Last 3 days", "स्थिर रुझान · पिछले 3 दिन")}
                </b>
              </article>
            )}
            <VitalStatus snapshot={vital} t={t} />
            <div className="cards">
              {[Droplets, HeartPulse, Thermometer, Activity].map((Icon, i) => {
                const [k, a, b, u] = fields[i],
                  r =
                    vital.sources[i] ||
                    (i === 3 ? vital.sources[4] : undefined);
                return (
                  <article key={k}>
                    <h3>
                      <Icon />
                      {i === 3 ? t("Blood pressure", "रक्तचाप") : t(a, b)}
                    </h3>
                    <h2>
                      {r
                        ? i === 3
                          ? (vital.sources[3]?.sys ?? "—") +
                            "/" +
                            (vital.sources[4]?.dia ?? "—")
                          : displayValue(k, r[k])
                        : "—"}{" "}
                      <small>{u}</small>
                    </h2>
                    <small>{r?.date || t("Not recorded", "दर्ज नहीं")}</small>
                  </article>
                );
              })}
            </div>
            <details className="carePanel">
              <summary>
                {t(
                  "View reference ranges & home care",
                  "सामान्य सीमाएँ और घर पर देखभाल देखें",
                )}
              </summary>
              <HomeCare snapshot={vital} t={t} />
              {medicationList()}
            </details>
            <div className="columns">
              {demo ? (
                <>
                  <article>
                    <div className="row">
                      <h3>{t("10-day trend", "10 दिन का रुझान")}</h3>
                      <small>
                        {day(9)} – {day()}
                      </small>
                    </div>
                    <div className="demoTabs">
                      {[0, 1, 5, 13].map((i) => (
                        <button
                          key={i}
                          aria-pressed={demoMetric === i}
                          onClick={() => setDemoMetric(i)}
                        >
                          {i === 0 ? "SpO₂ (%)" : t(fields[i][1], fields[i][2])}
                        </button>
                      ))}
                    </div>
                    {chart(demoMetric, 10, dashboardRows)}
                    <button
                      onClick={() => {
                        setDemoDays(30);
                        selectOffset(0);
                        go(3);
                      }}
                    >
                      {t("Explore 30-day history", "30 दिन का इतिहास देखें")}{" "}
                      <ArrowRight />
                    </button>
                    <br />{" "}
                    <small>
                      {t(
                        "Day 54 · Rajesh reviewed his care plan with his clinician.",
                        "दिन 54 · राजेश ने डॉक्टर के साथ देखभाल योजना की समीक्षा की।",
                      )}
                    </small>
                  </article>
                  <article className="accent">
                    <h3>
                      <Sparkles />
                      {t("Sample AI summary", "AI सारांश का उदाहरण")}
                    </h3>
                    <p>
                      {t(
                        "On day 54, oxygen saturation dipped to 93% and pulse rose to 96 bpm. Rajesh contacted his care team and followed their plan.",
                        "दिन 54 पर ऑक्सीजन 93% और नाड़ी 96 थी। राजेश ने डॉक्टर से संपर्क किया और उनकी योजना का पालन किया।",
                      )}
                    </p>
                    <p>
                      {t(
                        "Over the last three days, oxygen stayed at 96–97%, pulse at 78–80 bpm and breathlessness remained mild. Activity rose from 26 to 30 minutes.",
                        "पिछले तीन दिन ऑक्सीजन 96–97%, नाड़ी 78–80 और साँस फूलना हल्का रहा। गतिविधि 26 से 30 मिनट हुई।",
                      )}
                    </p>
                    <small>
                      {t(
                        "Simulated example only. It does not establish a treatment effect.",
                        "यह काल्पनिक उदाहरण है। इससे उपचार का प्रभाव सिद्ध नहीं होता।",
                      )}
                    </small>
                  </article>
                </>
              ) : (
                <>
                  <article>
                    <div className="row">
                      <h3>{t("Breathlessness", "साँस फूलना")}</h3>
                      <small>{t("Last 7 days", "पिछले 7 दिन")}</small>
                    </div>
                    {sampleControls}
                    {chart(5, 7, historyPoints)}
                    <button onClick={() => go(3)}>
                      {menu[3]} <ArrowRight />
                    </button>
                  </article>
                  <article className="accent">
                    <h3>
                      <Sparkles />
                      {menu[2]}
                    </h3>
                    <p>
                      {answer(0) ||
                        (!today
                          ? t(
                              "Complete today’s check-in to compare your symptoms with the past week.",
                              "सप्ताह से तुलना के लिए आज की जाँच करें।",
                            )
                          : t(
                              "Your recorded comparison is ready.",
                              "तुलना उपलब्ध है।",
                            ))}
                    </p>
                    <button onClick={() => go(2)}>
                      {t("Review changes", "बदलाव देखें")} →
                    </button>
                  </article>
                </>
              )}
            </div>
            <div className="columns">
              <article>
                <h3>{t("Recent check-ins", "हाल की जाँच")}</h3>
                {dashboardRows.slice(0, demo ? 10 : 4).map((r) => (
                  <details key={r.date}>
                    <summary className="row">
                      {r.date}
                      <b>
                        SpO₂ {r.oxygen || "—"} · {translate(r.breath) || "—"}{" "}
                        <ChevronDown />
                      </b>
                    </summary>
                    {detail(r, !demo)}
                  </details>
                ))}
              </article>
              <article>
                {demo ? (
                  <>
                    <h3>
                      {demoMetric === 5
                        ? "SpO₂ (%)"
                        : t("Breathlessness", "साँस फूलना")}
                    </h3>
                    {chart(demoMetric === 5 ? 0 : 5, 10, dashboardRows)}{" "}
                  </>
                ) : (
                  <>
                    <h3>{t("Quick access", "त्वरित पहुँच")}</h3>
                    {[
                      t("Breathing exercises", "श्वास व्यायाम"),
                      t("Home rehabilitation", "घर पर पुनर्वास"),
                      t("Weekly report", "साप्ताहिक रिपोर्ट"),
                    ].map((x, i) => (
                      <button
                        className="link"
                        key={x}
                        onClick={() => {
                          go(i === 2 ? 3 : 5);
                          if (i === 1)
                            setTimeout(
                              () =>
                                document
                                  .getElementById("rehab")
                                  ?.scrollIntoView(),
                              50,
                            );
                        }}
                      >
                        {x}
                        <ArrowRight />
                      </button>
                    ))}
                  </>
                )}
              </article>
            </div>
          </>
        )}
        {screen === 1 && (
          <div className={step === 3 ? undefined : "columns"}>
            <form onSubmit={submit}>
              <div className="steps">
                {steps.map((s, i) => (
                  <button
                    type="button"
                    key={i}
                    disabled={busy || i > unlockedStep}
                    aria-current={step === i}
                    onClick={(event) => {
                      if (
                        i > step &&
                        !event.currentTarget.form?.reportValidity()
                      )
                        return;
                      if (
                        i > step &&
                        step === 0 &&
                        form.sys &&
                        form.dia &&
                        +form.sys <= +form.dia
                      ) {
                        notify(t("Check blood pressure values", "रक्तचाप जाँचें"));
                        return;
                      }
                      notify("");
                      setStep(i);
                    }}
                  >
                    {i + 1}. {s}
                  </button>
                ))}
              </div>
              <h2>{steps[step]}</h2>
              <div className="inputs">
                {fields
                  .slice(step * 5, step * 5 + 5)
                  .map(([k, a, b, u, max]) =>
                    typeof u === "string" ? (
                      <label key={k}>
                        {t(a, b)} ({u})
                        <input
                          type="number"
                          min={
                            k === "temp"
                              ? 40
                              : ["minutes", "uses"].includes(k)
                                ? 0
                                : 1
                          }
                          max={max}
                          step={k === "temp" ? 0.1 : 1}
                          placeholder="—"
                          value={displayValue(k, form[k]) || ""}
                          onChange={(e) =>
                            edit({
                              ...form,
                              [k]:
                                k === "temp" && e.target.value
                                  ? String(
                                      +((+e.target.value - 32) / 1.8).toFixed(
                                        5,
                                      ),
                                    )
                                  : e.target.value,
                            })
                          }
                        />
                      </label>
                    ) : (
                      <fieldset key={k}>
                        <legend>{t(a, b)}</legend>
                        {u.map((v) => (
                          <button
                            type="button"
                            key={v}
                            aria-pressed={form[k] === v}
                            onClick={() =>
                              edit({ ...form, [k]: form[k] === v ? "" : v })
                            }
                          >
                            {translate(v)}
                          </button>
                        ))}
                      </fieldset>
                    ),
                  )}
              </div>
              {step === 2 && (
                <label>
                  {t(
                    "Medicine, dose and time taken (optional)",
                    "दवा, ली गई खुराक और समय (वैकल्पिक)",
                  )}
                  <textarea
                    maxLength={500}
                    value={form.doseLog || ""}
                    onChange={(e) => edit({ ...form, doseLog: e.target.value })}
                  />
                </label>
              )}{" "}
              {step === 3 && (
                <>
                  {guest && (
                    <p>
                      {t(
                        "Guest attachments stay in this tab until you refresh or exit. Use sample files only.",
                        "अतिथि फ़ाइलें इसी टैब में रहेंगी। रीफ़्रेश करने या बाहर निकलने पर हट जाएँगी। केवल नमूना फ़ाइलें चुनें।",
                      )}
                    </p>
                  )}
                  <ReportPicker
                    t={t}
                    reports={[...(form.reports || []), ...pendingReports]}
                    disabled={busy || !trial}
                    remaining={
                      8 - (form.reports?.length || 0) - pendingReports.length
                    }
                    onPick={(picked) =>
                      setPendingReports((current) => [...current, ...picked])
                    }
                  />
                  <ReportList
                    t={t}
                    reports={[...(form.reports || []), ...pendingReports]}
                    remove={
                      busy
                        ? undefined
                        : (id) => {
                            edit({
                              ...form,
                              reports: (form.reports || []).filter(
                                (report) => report.id !== id,
                              ),
                            });
                            setPendingReports((current) =>
                              current.filter((report) => report.id !== id),
                            );
                          }
                    }
                  />
                </>
              )}
              {step === 4 && (
                <>
                  {detail(form, false)}
                  <p>{form.doseLog}</p>
                  <ReportList
                    t={t}
                    reports={[...(form.reports || []), ...pendingReports]}
                  />
                  <ForecastPicker
                    t={t}
                    forecast={forecast}
                    onChange={setForecast}
                    disabled={busy}
                  />
                  <button type="button" onClick={() => setStep(3)}>
                    {t("Edit reports", "रिपोर्ट बदलें")}
                  </button>
                  <textarea
                    maxLength={500}
                    value={form.notes || ""}
                    onChange={(e) => edit({ ...form, notes: e.target.value })}
                    placeholder={t("Anything else you noticed?", "अन्य जानकारी")}
                  />
                  <small>
                    {aiEnabled
                      ? privacy
                      : t("AI off · Save only", "AI बंद · केवल सहेजें")}
                  </small>
                </>
              )}
              <div className="row">
                <button
                  type="button"
                  onClick={() => (step ? setStep(step - 1) : go(0))}
                >
                  {t("Back", "पीछे")}
                </button>
                <button disabled={busy || !trial} className="primary">
                  {step < 4
                    ? step === 3
                      ? t("Continue to review", "समीक्षा पर जाएँ")
                      : t("Next", "आगे")
                    : aiEnabled
                      ? t("Save & analyze", "सहेजें और विश्लेषण करें")
                      : t("Save", "सहेजें")}{" "}
                  <ArrowRight />
                </button>
              </div>
            </form>
            <div>
              {step !== 3 && plan}
              <article hidden={step === 3}>
                <h3>{t("Previous check-in", "पिछली जाँच")}</h3>
                {rows[0] && detail(rows[0])}
              </article>
            </div>
          </div>
        )}
        {screen === 2 && (
          <div className="columns" id="print">
            <article data-report-text>
              <h2>{t("Daily COPD report", "दैनिक COPD रिपोर्ट")}</h2>
              <p>{reportDate}</p>
              <label className="report-controls">
                {t("Report date", "रिपोर्ट की तारीख")}
                <select
                  value={reportDate}
                  disabled={busy}
                  onChange={(event) => {
                    setShareMeds(false);
                    permitFiles(false);
                    setReportDate(event.target.value);
                    notify("");
                  }}
                >
                  {[...new Set<string>([day(), ...rows.map((row) => row.date)])]
                    .sort()
                    .reverse()
                    .map((date) => (
                      <option key={date}>{date}</option>
                    ))}
                </select>
              </label>
              <h3>{t("Recorded comparison", "दर्ज तुलना")}</h3>
              {!reportEntry && launch}
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {(hi
                        ? ["माप", "कल", "आज", "अंतर", "७ दिन औसत"]
                        : [
                            "Reading",
                            "Yesterday",
                            "Selected day",
                            "Change",
                            "Prior 7d avg",
                          ]
                      ).map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map((x, i) => (
                      <tr key={i} className={x.worse ? "warn" : ""}>
                        <td>
                          {t(fields[i][1], fields[i][2])}
                          {i === 2 ? " (°F)" : ""}
                        </td>
                        <td>{translate(x.yesterday) || "—"}</td>
                        <td>{translate(x.current) || "—"}</td>
                        <td>
                          {x.worse ? t("Increased", "बढ़ा") : (x.delta ?? "—")}
                        </td>
                        <td>{x.average ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>{reportEntry?.notes}</p>
              {reportEntry && (
                <>
                  <h3>{t("Understanding each reading", "हर माप को समझें")}</h3>
                  {explain(rows, reportDate, t).map((line) => (
                    <p className="doseDay" key={line}>
                      {line}
                    </p>
                  ))}
                </>
              )}
              {reportEntry && (
                <HomeCare
                  t={t}
                  snapshot={vitalSnapshot([reportEntry], reportDate, "")}
                  historical={reportDate !== day()}
                />
              )}
              <small>
                {t(
                  "Calculated from available entries. A dash means no comparable value.",
                  "उपलब्ध मापों से गणना। डैश का अर्थ है तुलना उपलब्ध नहीं।",
                )}
              </small>
            </article>
            <div>
              <article className="accent" data-report-text>
                {reviewing ? (
                  <div className="lungReview" role="status">
                    <div aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <img src="/lungs.svg" alt="" width="72" height="72" />
                    </div>
                    <strong>
                      {guest
                        ? t(
                            "Simulated review · Guest demo",
                            "अतिथि डेमो · उदाहरण समीक्षा",
                          )
                        : t(
                            "Preparing your AI report",
                            "AI रिपोर्ट तैयार हो रही है",
                          )}
                    </strong>
                    <span>
                      {t(
                        "Vital signs · Symptoms · Daily activity",
                        "माप · लक्षण · दैनिक गतिविधि",
                      )}
                    </span>
                    <progress
                      aria-label={t("Preparing summary", "सारांश बन रहा है")}
                    />
                    <small>
                      {t(
                        "Allow at least 20 seconds. Your summary will appear here.",
                        "कम से कम 20 सेकंड प्रतीक्षा करें। सारांश यहाँ दिखेगा।",
                      )}
                    </small>
                  </div>
                ) : (
                  <>
                    <h3>
                      <Sparkles />
                      {guest
                        ? t("Calculated summary", "गणना का सारांश")
                        : answer(0)
                          ? menu[2]
                          : t("Calculated comparison", "गणना से तुलना")}
                    </h3>
                    <p>
                      {answer(0) ||
                        (reportEntry
                          ? overview(rows, reportDate, t)
                          : t(
                              "Complete today’s check-in first.",
                              "आज की जाँच पूरी करें।",
                            ))}
                    </p>
                    {!guest && !!reportEntry?.reports?.length && (
                      <div className="report-controls">
                        <h3>
                          {t(
                            "Review supporting documents",
                            "दस्तावेज़ों की समीक्षा",
                          )}
                        </h3>
                        {reportEntry.reports.map((r) => (
                          <div key={r.id}>{r.name}</div>
                        ))}
                        <label>
                          <input
                            type="checkbox"
                            checked={reviewFiles}
                            disabled={busy}
                            onChange={(e) => permitFiles(e.target.checked)}
                          />
                          {t(
                            "Send all files listed above to OpenAI with this check-in history. Use only written reports or prescription photos, not scans of anatomy. The saved summary and PDF may contain medication details. Verify with your clinician.",
                            "ऊपर की सभी फ़ाइलें जाँच इतिहास के साथ OpenAI को भेजें। केवल लिखित रिपोर्ट या पर्चे की तस्वीरें भेजें। सारांश और PDF में दवा का विवरण आ सकता है। डॉक्टर से जाँचें।",
                          )}
                        </label>
                      </div>
                    )}
                    <button
                      disabled={busy || !reportEntry || !aiEnabled}
                      onClick={() =>
                        analyze(
                          0,
                          profile,
                          reportDate,
                          reviewFiles && !guest
                            ? (reportEntry.reports || []).map((r) => r.id)
                            : [],
                        )
                      }
                    >
                      {guest
                        ? t("Refresh local summary", "सारांश अपडेट करें")
                        : t("Generate daily AI summary", "दैनिक AI सारांश बनाएँ")}
                    </button>
                  </>
                )}
              </article>
              {reportEntry && (
                <>
                  <small>
                    {guest
                      ? t(
                          "Guest summaries use check-in fields only. Sign in for OpenAI summaries.",
                          "अतिथि सारांश जाँच के माप से बनते हैं। OpenAI के लिए लॉग इन करें।",
                        )
                      : t(
                          "OpenAI uses up to eight days of check-ins and notes. Files require separate consent each time. Dose logs are excluded.",
                          "OpenAI आठ दिन तक के माप और नोट देखता है। फ़ाइलों के लिए अलग अनुमति चाहिए। खुराक लॉग शामिल नहीं हैं।",
                        )}
                  </small>
                  <ForecastPicker
                    t={t}
                    forecast={forecast}
                    onChange={setForecast}
                    disabled={busy}
                  />
                  <div data-report-text>
                    <ReportGuidance
                      t={t}
                      forecast={forecast}
                      urgent={needsCare(reportEntry, true)}
                      worsening={
                        reportEntry.change === "Worse" ||
                        stats.some((item) => item.worse)
                      }
                      canExercise={Boolean(profile.plan)}
                    />
                    {medicationList(true)}
                    <ReviewPlan
                      rows={rows}
                      date={reportDate}
                      t={t}
                      share={shareMeds}
                      setShare={setShareMeds}
                    />
                    {guest && (
                      <strong>
                        {t(
                          "Fictional guest report · Simulated AI",
                          "काल्पनिक अतिथि रिपोर्ट · डेमो AI",
                        )}
                      </strong>
                    )}
                    <ReportNotice t={t} />
                  </div>
                  {reportActions()}
                </>
              )}
              <div className="report-controls">{plan}</div>
            </div>
          </div>
        )}
        {screen === 3 && (
          <>
            <article className="demoBanner row">
              <strong>
                {demo
                  ? t(
                      "Rajesh Sharma · Fictional readings",
                      "राजेश शर्मा · काल्पनिक रिकॉर्ड",
                    )
                  : guest
                    ? t("Fictional guest records", "काल्पनिक रिकॉर्ड")
                    : t("My health records", "मेरे स्वास्थ्य रिकॉर्ड")}
              </strong>
              {demo && (
                <button onClick={() => switchView(false)}>
                  {t("View my records", "मेरे रिकॉर्ड देखें")}
                </button>
              )}
            </article>
            <article>
              <div className="row">
                <div>
                  {[0, 1, 5, 6].map((i) => (
                    <button
                      key={i}
                      aria-pressed={metric === i}
                      onClick={() => measure(i)}
                    >
                      {t(fields[i][1], fields[i][2])}
                    </button>
                  ))}
                </div>
                <div>
                  {[7, 15, 30].map((n) => (
                    <button
                      key={n}
                      aria-pressed={historyDays === n}
                      onClick={() => {
                        selectOffset(0);
                        demo ? setDemoDays(n) : period(n);
                      }}
                    >
                      {n} {t("days", "दिन")}
                    </button>
                  ))}
                </div>
              </div>
              {sampleControls}
              {chart(metric, historyDays, historyPoints)}
              <div className="row">
                <strong aria-live="polite">
                  {selected?.sample
                    ? t("Fictional sample · ", "काल्पनिक माप · ")
                    : ""}
                  {selectedDate} · {t(fields[metric][1], fields[metric][2])} ·{" "}
                  {selected?.[fields[metric][0]]
                    ? translate(selected[fields[metric][0]]) +
                      (metric === 0 ? "%" : metric === 1 ? " bpm" : "")
                    : t("No reading", "माप नहीं है")}
                </strong>
                <small>
                  {demo ? historyDays : actualCount} / {historyDays}{" "}
                  {demo
                    ? t("sample days", "काल्पनिक दिन")
                    : t("days recorded", "दिन दर्ज")}
                </small>
              </div>
              <label>
                {t("Explore by date", "तारीख चुनें")}
                <input
                  type="range"
                  min="0"
                  max={historyDays - 1}
                  value={historyDays - 1 - selectedOffset}
                  aria-valuetext={selectedDate}
                  onChange={(e) =>
                    selectOffset(historyDays - 1 - Number(e.target.value))
                  }
                />
              </label>

              {demo && (
                <p>
                  <b style={{ color: "#92400e" }}>
                    {day(6)} · {t("Care plan review", "देखभाल योजना की समीक्षा")}
                  </b>{" "}
                  ·{" "}
                  {t(
                    "The dashed line marks when Rajesh contacted his clinician after a simulated app prompt.",
                    "बिंदीदार रेखा उस दिन को दिखाती है जब राजेश ने डेमो ऐप के सुझाव पर डॉक्टर से संपर्क किया।",
                  )}
                </p>
              )}
            </article>
            <div className="columns">
              <article>
                {visible.map((r) => (
                  <details key={r.date}>
                    <summary className="row">
                      {r.date}
                      <b>
                        {r[fields[metric][0]]
                          ? translate(r[fields[metric][0]])
                          : "—"}{" "}
                        <ChevronDown />
                      </b>
                    </summary>
                    {detail(r, !demo)}
                  </details>
                ))}
              </article>
              {demo ? (
                <article className="accent">
                  <h3>
                    {t(
                      "Review day vs. last 3 days",
                      "समीक्षा का दिन और पिछले 3 दिन",
                    )}
                  </h3>
                  {[0, 1, 5, 6].map((i) => {
                    const [key, en, local, unit] = fields[i];
                    const values = dashboardRows
                      .slice(0, 3)
                      .map((row) => row[key]);
                    const recent =
                      typeof unit === "string"
                        ? Math.min(...values) +
                          "–" +
                          Math.max(...values) +
                          " " +
                          unit
                        : [...new Set(values)].map(translate).join(" / ");
                    return (
                      <p key={i}>
                        <b>{t(en, local)}</b>
                        <br />
                        {translate(dashboardRows[6][key])}{" "}
                        {typeof unit === "string" ? unit : ""} → {recent}
                      </p>
                    );
                  })}
                  <small>
                    {t(
                      "The last three days show a steadier pattern in this fictional example. The chart cannot establish what caused the change.",
                      "इस काल्पनिक उदाहरण में अंतिम तीन दिन अधिक स्थिर रहे। ग्राफ़ से बदलाव का कारण सिद्ध नहीं होता।",
                    )}
                  </small>
                </article>
              ) : (
                <article id="print">
                  <div data-report-text>
                    <h3>{t("Weekly report", "साप्ताहिक रिपोर्ट")}</h3>
                    {day(6)} — {day()} · {week.length}/7
                    {fields.slice(0, 5).map(([k, a, b]) => {
                      const readings = week
                        .filter((r) => r[k])
                        .map((r) => +displayValue(k, r[k]));
                      return (
                        <div className="row" key={k}>
                          {t(a, b)}
                          {k === "temp" ? " (°F)" : ""}{" "}
                          <b>
                            {readings.length
                              ? Math.min(...readings) +
                                " – " +
                                Math.max(...readings)
                              : "—"}
                          </b>
                        </div>
                      );
                    })}
                    {week.length > 0 && (
                      <p>{overview(rows, week[0].date, t)}</p>
                    )}
                    <p>{answer(2) || weeklySummary(week)}</p>
                    {week.length > 0 && (
                      <>
                        <b>
                          {t(
                            "Latest check-in this week",
                            "इस सप्ताह की अंतिम जाँच",
                          )}
                        </b>
                        <HomeCare
                          t={t}
                          snapshot={vitalSnapshot(week, week[0].date, "")}
                          historical={week[0].date !== day()}
                        />
                      </>
                    )}
                  </div>
                  {week.length > 0 && (
                    <>
                      <ForecastPicker
                        t={t}
                        forecast={forecast}
                        onChange={setForecast}
                        disabled={busy}
                      />
                      <div data-report-text>
                        <ReportGuidance
                          t={t}
                          forecast={forecast}
                          urgent={needsCare(week[0], true)}
                          worsening={
                            week.some((row) => needsCare(row)) ||
                            stats.some((item) => item.worse)
                          }
                          canExercise={Boolean(profile.plan)}
                        />
                        {medicationList(true)}
                        <ReviewPlan
                          rows={rows}
                          date={day()}
                          t={t}
                          share={shareMeds}
                          setShare={setShareMeds}
                        />
                        {guest && (
                          <strong>
                            {t(
                              "Fictional guest report · Simulated AI",
                              "काल्पनिक अतिथि रिपोर्ट · डेमो AI",
                            )}
                          </strong>
                        )}
                        <ReportNotice t={t} />
                      </div>
                      {reportActions()}
                    </>
                  )}
                  <button
                    disabled={!week.length || !aiEnabled || busy}
                    className="primary"
                    onClick={() => analyze(2)}
                  >
                    {t("Generate weekly report", "साप्ताहिक रिपोर्ट बनाएँ")}
                  </button>
                  <div className="printOnly">
                    {week.map((r) => (
                      <section key={r.date}>
                        <b>{r.date}</b>
                        {detail(r)}
                      </section>
                    ))}
                  </div>
                </article>
              )}
            </div>
          </>
        )}
        {screen === 3 && !demo && profile.reportHistory?.length > 0 && (
          <article>
            <h2>
              {t("Saved reports & AI answers", "सहेजी गई रिपोर्ट और AI उत्तर")}
            </h2>
            {profile.reportHistory.map((item) => (
              <details key={item.id}>
                <summary>
                  {item.date} ·{" "}
                  {
                    [
                      t("Daily AI summary", "दैनिक AI सारांश"),
                      actions[1],
                      actions[2],
                      t("Report explanation", "रिपोर्ट विवरण"),
                      t("Check-in", "दैनिक जाँच"),
                    ][item.kind]
                  }{" "}
                  · {new Date(item.created).toLocaleString()}
                </summary>
                {item.question && <strong>{item.question}</strong>}
                <p style={{ whiteSpace: "pre-wrap" }}>{item.answer}</p>
                {item.forecast && (
                  <p>
                    {item.forecast.place} · {item.forecast.date} ·{" "}
                    {fahrenheit(item.forecast.low)}–
                    {fahrenheit(item.forecast.high)} °F
                  </p>
                )}
                {item.readings?.map((row) => (
                  <details key={row.date}>
                    <summary>{row.date}</summary>
                    {detail(row, false)}
                    <HomeCare
                      t={t}
                      snapshot={vitalSnapshot([row], row.date, "")}
                      historical
                    />
                  </details>
                ))}
                {medicationList()}
                {guest && (
                  <strong>
                    {t(
                      "Fictional guest report · Simulated AI",
                      "काल्पनिक अतिथि रिपोर्ट · डेमो AI",
                    )}
                  </strong>
                )}
                <ReportNotice t={t} />
              </details>
            ))}
          </article>
        )}
        {screen === 4 && (
          <div className="columns">
            <article>
              <p>
                {t(
                  "Questions and AI answers are saved in History & reports.",
                  "सवाल और AI उत्तर इतिहास में सहेजे जाते हैं।",
                )}
              </p>
              <button
                disabled={busy}
                aria-pressed={!uploadMode}
                onClick={() => {
                  notify("");
                  mode(false);
                  respond("");
                }}
              >
                {menu[4]}
              </button>
              <button
                disabled={busy}
                aria-pressed={uploadMode}
                onClick={() => {
                  notify("");
                  mode(true);
                  respond("");
                }}
              >
                {t("Understand my report", "रिपोर्ट समझें")}
              </button>
              {guest && uploadMode ? (
                <>
                  <p>
                    {t(
                      "Fictional spirometry report · FEV₁ 1.8 L",
                      "काल्पनिक रिपोर्ट · FEV₁ 1.8 लीटर",
                    )}
                  </p>
                  <button className="primary" onClick={() => analyze(3)}>
                    {t("Explain sample report", "नमूना रिपोर्ट समझाएँ")}
                  </button>
                </>
              ) : uploadMode ? (
                <>
                  <p>
                    {t(
                      "Select one PDF, JPG or PNG up to 5 MB. The app does not save the original.",
                      "एक PDF, JPG या PNG चुनें, 5 MB तक। मूल फ़ाइल सहेजी नहीं जाएगी।",
                    )}
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      select(e.target.files[0]);
                      allow(false);
                      respond("");
                    }}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={permission}
                      onChange={(e) => allow(e.target.checked)}
                    />
                    {t(
                      "Send this entire file to OpenAI for explanation",
                      "पूरी फ़ाइल OpenAI को भेजें",
                    )}
                  </label>
                  <button
                    className="primary"
                    disabled={busy || !permission || !file || !aiEnabled}
                    onClick={() => analyze(3)}
                  >
                    {t("Explain report", "रिपोर्ट समझाएँ")}
                  </button>
                </>
              ) : (
                <>
                  {(hi
                    ? [
                        "COPD क्या है?",
                        "ऑक्सीजन स्तर क्या है?",
                        "डॉक्टर से क्या पूछूँ?",
                        "इस सप्ताह क्या बदला?",
                      ]
                    : [
                        "What is COPD?",
                        "What does SpO₂ mean?",
                        "What should I ask my doctor?",
                        "What changed this week?",
                      ]
                  ).map((x) => (
                    <button key={x} onClick={() => ask(x)}>
                      {x}
                    </button>
                  ))}
                  <textarea
                    maxLength={400}
                    value={question}
                    onChange={(e) => ask(e.target.value)}
                    placeholder={t("Ask a question", "सवाल पूछें")}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={include}
                      onChange={(e) => context(e.target.checked)}
                    />
                    {t(
                      "Include recent records and notes",
                      "हाल के आँकड़े और नोट शामिल करें",
                    )}
                  </label>
                  <button
                    className="primary"
                    disabled={!aiEnabled || busy || !question.trim()}
                    onClick={() => analyze(1)}
                  >
                    {t("Send question", "प्रश्न भेजें")}
                  </button>
                </>
              )}
              {!aiEnabled && (
                <p>
                  {t(
                    "Check AI consent and trial in Profile.",
                    "प्रोफ़ाइल में अनुमति और परीक्षण जाँचें।",
                  )}
                </p>
              )}
            </article>
            <article
              className="accent"
              id={
                uploadMode && (reply || profile.reviewed) ? "print" : undefined
              }
            >
              <div data-report-text>
                <h3>
                  <Sparkles />
                  {localReply && !uploadMode
                    ? t("Built-in answer · No AI", "स्थानीय उत्तर · बिना AI")
                    : t("AI response", "AI उत्तर")}
                </h3>
                <p>
                  {reply ||
                    t(
                      "Educational information only. Confirm clinical decisions with your doctor.",
                      "केवल जानकारी। डॉक्टर से परामर्श करें।",
                    )}
                </p>
                {uploadMode && (reply || profile.reviewed) && (
                  <>
                    {!reply && <p>{profile.reviewed}</p>}
                    {medicationList(true)}
                    {guest && (
                      <strong>
                        {t(
                          "Fictional guest report · Simulated AI",
                          "काल्पनिक अतिथि रिपोर्ट · डेमो AI",
                        )}
                      </strong>
                    )}
                    <ReportNotice t={t} />
                  </>
                )}
              </div>
              {uploadMode && (reply || profile.reviewed) && reportActions()}
            </article>
          </div>
        )}
        {screen === 8 && (
          <div className="guide" style={{ maxWidth: 800, margin: "auto" }}>
            <GuideContent t={t} />
          </div>
        )}
        {screen === 5 && (
          <>
            <button className="primary" onClick={() => go(8)}>
              <BookOpen />
              {t("About asthma & COPD", "अस्थमा और सीओपीडी के बारे में")}{" "}
              <ArrowRight />
            </button>
            <p>
              {t(
                "Ask your clinician before starting an exercise programme.",
                "व्यायाम शुरू करने से पहले डॉक्टर से सलाह लें।",
              )}
            </p>
            <div className="library">
              {[
                [
                  "Pursed-lip breathing",
                  "होंठ सिकोड़कर साँस",
                  "pursed-lip-breathing-video",
                ],
                ["Belly breathing", "पेट से साँस", "belly-breathing-video"],
                [
                  "Home rehabilitation",
                  "घर पर पुनर्वास",
                  "https://royalpapworth.nhs.uk/our-services/physiotherapy/patient-information",
                ],
                [
                  "Seated stretches & gentle movement",
                  "बैठकर हल्की गतिविधि",
                  "https://www.lung.org/help-support/patient-caregiver-network/members/wellness-hub/energized-life",
                ],
                [
                  "Activity pacing",
                  "गतिविधि की गति",
                  "https://www.lung.org/lung-health-diseases/lung-disease-lookup/copd/living-with-copd",
                ],
              ].map(([a, b, url], i) => (
                <article key={a} id={i === 2 ? "rehab" : undefined}>
                  <Wind />
                  <h3>{t(a, b)}</h3>
                  <p>
                    {i === 2
                      ? "Royal Papworth NHS"
                      : "American Lung Association"}{" "}
                    · English
                  </p>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      i < 2
                        ? "https://www.lung.org/lung-health-diseases/lung-disease-lookup/copd/resource-library/" +
                          url
                        : url
                    }
                  >
                    {i < 2
                      ? t("Watch video", "वीडियो देखें")
                      : t("Open resource", "संसाधन खोलें")}{" "}
                    ↗
                  </a>
                  <button
                    className="link"
                    disabled={busy || !trial}
                    onClick={() =>
                      persist({
                        ...profile,
                        done: {
                          ...profile.done,
                          [day() + i]: !profile.done[day() + i],
                        },
                      })
                    }
                  >
                    {profile.done[day() + i]
                      ? t("✓ Completed today", "✓ आज पूरा")
                      : t("Mark completed", "पूरा किया")}
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
        {screen === 6 && (
          <div className="columns">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const values = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                const saved = await persist({
                  ...profile,
                  ...values,
                  prescribedSchedule: JSON.parse(
                    String(values.prescribedSchedule),
                  ),
                  consent: true,
                  ai: !!values.ai,
                  lang: hi,
                });
                if (saved) go(0);
              }}
            >
              {[
                ["name", "Preferred name", "नाम"],
                ["age", "Age", "आयु"],
              ].map(([k, a, b]) => (
                <label key={k}>
                  {t(a, b)}
                  <input
                    required
                    name={k}
                    defaultValue={profile[k]}
                    type={k === "age" ? "number" : "text"}
                    min="18"
                    max="120"
                  />
                </label>
              ))}
              <label>
                {t("Role", "भूमिका")}
                <select name="role" defaultValue={profile.role}>
                  {["Patient", "Caregiver"].map((r) => (
                    <option value={r} key={r}>
                      {translate(r)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Medications", "दवाएँ")}
                <small>
                  {t(
                    "Copy the medicine name, strength, dose, timing and duration exactly from your current prescription. Use one line per medicine.",
                    "वर्तमान पर्चे से दवा का नाम, शक्ति, खुराक, समय और अवधि ज्यों की त्यों लिखें। हर दवा अलग पंक्ति में लिखें।",
                  )}
                </small>
                <textarea
                  name="medications"
                  defaultValue={profile.medications}
                />
              </label>
              <label>
                {t("Doctor’s plan · Original wording", "डॉक्टर की मूल योजना")}
                <textarea name="plan" defaultValue={profile.plan} />
              </label>
              <label>
                <input
                  required
                  type="checkbox"
                  defaultChecked={profile.consent}
                />
                {t(
                  "I have permission to record this information.",
                  "जानकारी दर्ज करने की अनुमति है।",
                )}
              </label>
              <label>
                <input type="checkbox" name="ai" defaultChecked={profile.ai} />
                {privacy}
              </label>
              <PrescriptionEditor t={t} items={profile.prescribedSchedule} />
              <button className="primary">{t("Save profile", "सहेजें")}</button>
            </form>
            <article>
              {!guest && <ChangePassword user={user} t={t} />}
              {toggle}
              <a
                download="health.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(JSON.stringify(profile))
                }
              >
                {t("Export records", "डेटा डाउनलोड")}
              </a>
              <button className="link" onClick={() => go(7)}>
                {t("Account", "खाता")}
              </button>
              {!guest && (
                <>
                  <button
                    onClick={async () => {
                      await db.auth.signOut();
                      location.reload();
                    }}
                  >
                    {t("Sign out", "बाहर निकलें")}
                  </button>
                  <button
                    onClick={async () => {
                      if (
                        confirm(t("Permanently delete account?", "खाता हटाएँ?"))
                      ) {
                        const bucket = reportsBucket();
                        // Supabase requires owned objects to be removed before deleting the account.
                        while (true) {
                          const { data: files, error: listError } =
                            await bucket.list(user.id, { limit: 100 });
                          if (listError) {
                            if (listError.message.includes("Bucket not found"))
                              break;
                            return notify(failure);
                          }
                          if (!files.length) break;
                          const { error: removeError } = await bucket.remove(
                            files.map((file) => user.id + "/" + file.name),
                          );
                          if (removeError) return notify(failure);
                        }
                        const { error } = await db.rpc("delete_profile");
                        if (error) return notify(failure);
                        await db.auth.signOut();
                        location.reload();
                      }
                    }}
                  >
                    {t("Delete account", "खाता हटाएँ")}
                  </button>
                </>
              )}
            </article>
          </div>
        )}
        {screen === 7 && (
          <article>
            <h3>{user.email}</h3>
            <button onClick={() => go(6)}>{menu[6]}</button>
          </article>
        )}
      </main>
    </>
  );
}
