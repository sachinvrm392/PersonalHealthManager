import { fahrenheit } from "./model";
type Reading = { date: string; [key: string]: any };
type Translate = (en: string, hi: string) => string;

export function vitalSnapshot(rows: Reading[], date: string, previous: string) {
  const current = rows.find((r) => r.date === date);
  const prior = rows.find((r) => r.date === previous);
  const has = (row: Reading | undefined, key: string) =>
    Number.isFinite(Number(row?.[key])) && Number(row?.[key]) > 0;
  // Never pair a new systolic or diastolic reading with an older measurement.
  const bp = has(current, "sys") || has(current, "dia") ? current : prior;
  const sources = ["oxygen", "pulse", "temp", "sys", "dia"].map((key, i) => {
    const row = i >= 3 ? bp : has(current, key) ? current : prior;
    return has(row, key) ? row : undefined;
  });
  return { current, sources, date, previous };
}

export function VitalStatus({
  snapshot,
  t,
}: {
  snapshot: ReturnType<typeof vitalSnapshot>;
  t: Translate;
}) {
  const { current, sources, previous, date } = snapshot;
  const [o, , c, s, d] = [
    +sources[0]?.oxygen,
    +sources[1]?.pulse,
    +sources[2]?.temp,
    +sources[3]?.sys,
    +sources[4]?.dia,
  ];
  const old = sources.some((r) => r?.date === previous);
  const fresh = sources.some((r) => r?.date === date);
  const incomplete = sources.some((r) => !r);
  const breathing = current?.breath === "Severe" || current?.change === "Worse";
  const emergency =
    current?.urgent ||
    (o <= 88 && sources[0]?.date === date) ||
    (c < 35 && sources[2]?.date === date);
  const prompt =
    (o <= 92 && sources[0]?.date === date) ||
    ((s >= 180 || d >= 120) && (sources[3] || sources[4])?.date === date) ||
    breathing;
  const flags = [
    ...assess(snapshot)
      .checks.filter((x) => x.state === "low" || x.state === "high")
      .map((x) => t(x.en, x.hi)),
    breathing && t("Breathing symptoms", "साँस के लक्षण"),
  ].filter(Boolean);
  const title = emergency
    ? t("Seek emergency help now", "अभी आपात सहायता लें")
    : prompt
      ? t("Contact your care team now", "अभी डॉक्टर से संपर्क करें")
      : flags.length
        ? t("Readings need review", "माप की समीक्षा करें")
        : incomplete
          ? t("More readings needed", "और माप चाहिए")
          : old
            ? t("Update today’s readings", "आज के माप दर्ज करें")
            : t("No alerts from these readings", "इन मापों में कोई चेतावनी नहीं");
  return (
    <article
      className={
        "vitalStatus " +
        (emergency ? "urgentVital" : flags.length ? "reviewVital" : "")
      }
      role="status"
    >
      <div className="row">
        <h3>{t("Overall health status", "समग्र स्वास्थ्य स्थिति")}</h3>
        <strong>{title}</strong>
      </div>
      <small>
        {old
          ? (fresh
              ? t("Today and yesterday", "आज और कल")
              : t("Yesterday only", "केवल कल")) +
            " · " +
            previous +
            (fresh ? " – " + date : "")
          : fresh
            ? t("Today", "आज") + " · " + date
            : t("No readings today or yesterday", "आज या कल का माप उपलब्ध नहीं")}
      </small>
      {flags.length > 0 && (
        <div>
          {t("Review", "समीक्षा करें")} · {flags.join(" · ")}
        </div>
      )}
      {emergency ? (
        <a href="tel:112">
          {t("Call 112 in India now.", "भारत में अभी 112 पर कॉल करें।")}
        </a>
      ) : (
        <>
          {old && (
            <div>
              {t(
                "Recheck yesterday’s values now. They may have changed.",
                "कल के माप अभी दोबारा जाँचें। वे बदल सकते हैं।",
              )}
            </div>
          )}
          {incomplete && (
            <div>
              {t(
                "Add missing readings in Daily check-in.",
                "दैनिक जाँच में बाकी माप दर्ज करें।",
              )}
            </div>
          )}
          {flags.length > 0 && !prompt && (
            <div>
              {t(
                "Recheck at rest and discuss unusual readings with your clinician.",
                "आराम करके दोबारा मापें और असामान्य माप पर डॉक्टर से बात करें।",
              )}
            </div>
          )}
          {(fresh || old || prompt) && (
            <small>
              {t(
                "General adult screening only. Follow your prescribed COPD targets. For severe difficulty breathing or chest pain, call 112 in India.",
                "यह सामान्य वयस्क जाँच है। डॉक्टर के COPD लक्ष्य मानें। साँस लेने में गंभीर कठिनाई या सीने में दर्द पर भारत में 112 पर कॉल करें।",
              )}
            </small>
          )}
        </>
      )}
    </article>
  );
}

const ranges = [
  ["oxygen", "Oxygen saturation", "ऑक्सीजन", 95, 100, "%"],
  ["pulse", "Resting heart rate", "आराम की नाड़ी", 60, 100, "bpm"],
  ["temp", "Temperature", "तापमान", 97.7, 99.1, "°F"],
  ["sys", "Systolic BP", "ऊपरी रक्तचाप", 90, 119, "mmHg"],
  ["dia", "Diastolic BP", "निचला रक्तचाप", 60, 79, "mmHg"],
] as const;

function assess(snapshot: ReturnType<typeof vitalSnapshot>) {
  const { sources, current } = snapshot;
  const checks = ranges.map(([key, en, hi, min, max, unit], i) => {
    const source = sources[i],
      value =
        key === "temp"
          ? fahrenheit(Number(source?.[key]))
          : Number(source?.[key]);
    return {
      en,
      hi,
      min,
      max,
      unit,
      value,
      date: source?.date,
      state: !source
        ? "missing"
        : value < min
          ? "low"
          : value > max
            ? "high"
            : "within",
    };
  });
  const [o, , c, s, d] = checks.map((x) => x.value);
  const emergency = !!current?.urgent || o <= 88 || c < 95;
  const prompt =
    o <= 92 ||
    s >= 180 ||
    d >= 120 ||
    current?.breath === "Severe" ||
    current?.change === "Worse";
  return { checks, emergency, prompt };
}
export function needsCare(row?: Reading) {
  if (!row) return false;
  const { emergency, prompt } = assess(vitalSnapshot([row], row.date, ""));
  return emergency || prompt;
}
export function HomeCare({
  snapshot,
  t,
  historical = false,
}: {
  snapshot: ReturnType<typeof vitalSnapshot>;
  t: Translate;
  historical?: boolean;
}) {
  const { checks, emergency, prompt } = assess(snapshot);
  const abnormal = (i: number) => ["low", "high"].includes(checks[i].state);
  const labels = {
    missing: t("Missing", "दर्ज नहीं"),
    low: t("Below range", "सीमा से नीचे"),
    high: t("Above range", "सीमा से ऊपर"),
    within: t("Within range", "सीमा में"),
  };
  return (
    <div className="homeCare">
      <h3>
        {t("Vital signs & home care", "माप और घर पर देखभाल")} · {snapshot.date}
      </h3>
      <p>
        {t(
          "Typical adult resting ranges. Your clinician’s COPD targets take priority. Do not change oxygen flow or medicines on your own.",
          "वयस्कों की आराम की सामान्य सीमाएँ। डॉक्टर के COPD लक्ष्य प्राथमिक हैं। ऑक्सीजन प्रवाह या दवा स्वयं न बदलें।",
        )}
      </p>
      {(emergency || prompt) && (
        <p className="careWarning">
          <strong>
            {historical ||
            snapshot.sources.some((r) => r && r.date !== snapshot.date)
              ? t("If these findings apply now: ", "यदि अभी यही स्थिति है तो ")
              : ""}
            {emergency
              ? t(
                  "Seek emergency help now. Call 112 in India. Do not wait for home measures.",
                  "अभी आपात सहायता लें। भारत में 112 पर कॉल करें। घरेलू उपायों की प्रतीक्षा न करें।",
                )
              : t(
                  "Contact your care team now. Follow your COPD action plan.",
                  "अभी डॉक्टर से संपर्क करें। अपनी COPD कार्ययोजना का पालन करें।",
                )}
          </strong>
        </p>
      )}
      <p>
        {t(
          "For severe difficulty breathing or chest pain, call 112 in India immediately, regardless of the numbers.",
          "साँस लेने में गंभीर कठिनाई या सीने में दर्द हो तो माप चाहे जो हों, भारत में तुरंत 112 पर कॉल करें।",
        )}
      </p>
      {checks.map(({ en, hi, min, max, unit, state, value, date }) => (
        <div className="careLine" key={en}>
          <div>
            <b>{t(en, hi)}</b>
            <br />
            {t("Reference", "सीमा")} {min}–{max} {unit}
          </div>
          <div>
            <strong className={state}>
              {date ? value + " " + unit + " · " : ""}
              {labels[state]}
            </strong>
            {date && date !== snapshot.date && <div>{date}</div>}
          </div>
        </div>
      ))}
      {!emergency && !prompt && (
        <>
          <h3>{t("Steps at home", "घर पर देखभाल के कदम")}</h3>
          <ul>
            {checks.some((x) => !x.date) && (
              <li>
                {t(
                  "Record missing values at your next check-in. Missing values cannot be assessed.",
                  "अगली जाँच में छूटे माप दर्ज करें। इनका आकलन नहीं हुआ है।",
                )}
              </li>
            )}
            {abnormal(0) && (
              <li>
                {t(
                  "Sit still, warm your hand and recheck with the oximeter. Compare with your prescribed range. Call your care team if below your target.",
                  "स्थिर बैठें, हाथ गर्म करके ऑक्सीमीटर से फिर जाँचें। डॉक्टर के लक्ष्य से कम हो तो उनसे संपर्क करें।",
                )}
              </li>
            )}
            {abnormal(1) && (
              <li>
                {t(
                  "Rest quietly and check your pulse again. Note any palpitations or dizziness and tell your clinician.",
                  "आराम करके नाड़ी फिर जाँचें। धड़कन या चक्कर के बारे में डॉक्टर को बताएँ।",
                )}
              </li>
            )}
            {abnormal(2) && (
              <li>
                {t(
                  "Repeat with a digital thermometer as directed. Rest and contact your clinician if fever develops (100.4°F or more) or the reading stays unusual.",
                  "निर्देशानुसार डिजिटल थर्मामीटर से दोबारा जाँचें। आराम करें। 100.4°F या अधिक बुखार या लगातार असामान्य माप पर डॉक्टर से संपर्क करें।",
                )}
              </li>
            )}
            {(abnormal(3) || abnormal(4)) && (
              <li>
                {t(
                  "Sit quietly for 5 minutes with feet flat and arm supported at heart level. Take two blood pressure readings 1 minute apart. Share repeated unusual values with your clinician.",
                  "पैर जमीन पर और हाथ हृदय की ऊँचाई पर रखकर 5 मिनट आराम करें। 1 मिनट के अंतर पर दो बार रक्तचाप मापें। बार-बार असामान्य माप डॉक्टर को बताएँ।",
                )}
              </li>
            )}
            <li>
              {t(
                "Avoid smoke, take prescribed medicines as directed and log changes in breathing. Follow your clinician’s activity plan.",
                "धुएँ से बचें, दवाएँ निर्देशानुसार लें और साँस में बदलाव दर्ज करें। डॉक्टर की गतिविधि योजना का पालन करें।",
              )}
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
