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
  const [o, p, c, s, d] = [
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
    o < 95 && t("Oxygen saturation", "ऑक्सीजन"),
    (p < 60 || p > 100) && t("Resting heart rate", "आराम की नाड़ी"),
    (c < 36 || c >= 38) && t("Temperature", "तापमान"),
    (s < 90 || s >= 130) && t("Systolic BP", "ऊपरी रक्तचाप"),
    (d < 60 || d >= 80) && t("Diastolic BP", "निचला रक्तचाप"),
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
