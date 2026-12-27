import { fields, comparison, hindi } from "./model";
type T = (a: string, b: string) => string;
type Row = { date: string; [key: string]: any };
const hints = [
  [
    "Estimated blood oxygen. Compare with your prescribed target.",
    "खून में ऑक्सीजन का अनुमान। डॉक्टर के लक्ष्य से तुलना करें।",
  ],
  [
    "Beats per minute. Compare readings taken at rest.",
    "प्रति मिनट धड़कन। आराम की स्थिति में तुलना करें।",
  ],
  [
    "Body temperature. Use the same measurement method.",
    "शरीर का तापमान। एक ही तरीके से मापें।",
  ],
  ["Pressure when the heart beats.", "धड़कन के समय का दबाव।"],
  [
    "Pressure between heartbeats. Review both BP numbers together.",
    "धड़कनों के बीच का दबाव। दोनों माप साथ देखें।",
  ],
  [
    "How short of breath you felt, even if oxygen looked unchanged.",
    "ऑक्सीजन समान होने पर भी साँस की तकलीफ का स्तर।",
  ],
  ["How troublesome the cough felt.", "खाँसी से कितनी तकलीफ हुई।"],
  [
    "Tell your clinician about new colour changes.",
    "रंग बदलने पर डॉक्टर को बताएँ।",
  ],
  [
    "Compare mucus volume with your usual amount.",
    "बलगम की मात्रा की सामान्य से तुलना करें।",
  ],
  [
    "Your own baseline may differ from yesterday.",
    "आपकी सामान्य स्थिति कल से अलग हो सकती है।",
  ],
  [
    "Self-reported use, without confirming the dose.",
    "आपकी जानकारी। खुराक सत्यापित नहीं है।",
  ],
  [
    "Whether an inhaler was used. Ask for a technique review.",
    "इनहेलर का उपयोग। डॉक्टर से तरीका जाँचवाएँ।",
  ],
  [
    "Number of uses. Discuss increases with your care team.",
    "उपयोग की संख्या। बढ़ने पर डॉक्टर से बात करें।",
  ],
  [
    "Minutes active. Consider effort and rest breaks too.",
    "सक्रिय मिनट। मेहनत और आराम पर भी ध्यान दें।",
  ],
  ["How hard daily tasks felt.", "दैनिक काम कितने कठिन लगे।"],
];
const known = (v) => v != null && v !== "" && v !== "Unsure";
export function explain(rows: Row[], date: string, t: T) {
  const tr = (v) => t(v, hindi[v] || v);
  return comparison(rows, date).map(({ current, yesterday, average }, i) => {
    const [, en, hi, u] = fields[i];
    const unit = typeof u === "string" ? " " + u : "";
    const value = known(current)
      ? tr(current) + unit
      : t("Not recorded", "दर्ज नहीं");
    const prior = known(yesterday)
      ? t("Yesterday ", "कल ") + tr(yesterday) + unit
      : t("No prior-day value", "कल का माप नहीं");
    return (
      t(en, hi) +
      " · " +
      value +
      "\n" +
      prior +
      (average != null
        ? t(" · Prior average ", " · पिछला औसत ") + average + unit
        : "") +
      "\n" +
      t(hints[i][0], hints[i][1])
    );
  });
}
export function overview(rows: Row[], date: string, t: T) {
  const r = rows.find((x) => x.date === date);
  if (!r) return "";
  const stats = comparison(rows, date);
  const missing = stats.filter((s) => !known(s.current)).length;
  return [
    r.change === "Worse" || r.breath === "Severe"
      ? t(
          "You reported worse or severe breathing. If this is happening now, contact your care team promptly and follow your action plan, even if oxygen has improved.",
          "साँस बिगड़ने या गंभीर तकलीफ की सूचना है। अभी ऐसा है तो ऑक्सीजन बेहतर होने पर भी तुरंत डॉक्टर से संपर्क करें और कार्ययोजना मानें।",
        )
      : "",
    ...[9, 5, 6, 0, 1, 2, 3, 4, 10, 12, 13]
      .filter((i) => known(stats[i].current))
      .map((i) => {
        const { current, yesterday } = stats[i],
          [, en, hi, u] = fields[i];
        const val = (v) =>
          t(String(v), hindi[v] || String(v)) +
          (typeof u === "string" ? " " + u : "");
        return (
          t(en, hi) +
          " " +
          val(current) +
          (known(yesterday)
            ? String(current) === String(yesterday)
              ? t(" (unchanged)", " (समान)")
              : t(" vs yesterday ", " · कल ") + val(yesterday)
            : "")
        );
      }),
    missing
      ? t(
          missing + " fields missing or uncertain. No values inferred.",
          missing + " माप अनिश्चित या अनुपलब्ध हैं। अनुमान नहीं लगाया गया।",
        )
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
export function ReviewPlan({
  rows,
  date,
  t,
  share,
  setShare,
}: {
  rows: Row[];
  date: string;
  t: T;
  share: boolean;
  setShare: (v: boolean) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(date) - (6 - i) * 86400000).toISOString().slice(0, 10),
  );
  const entries = days.map((d) => rows.find((r) => r.date === d));
  const tr = (v) => (known(v) ? t(String(v), hindi[v] || String(v)) : "—");
  return (
    <div className="medicationList">
      <h3>{t("7-day medication & dose log", "7 दिन की दवा और खुराक")}</h3>
      <small>
        {t(
          "Reported use only. A dash means no entry. Follow your current prescription.",
          "दर्ज उपयोग। डैश का अर्थ जानकारी नहीं है। वर्तमान पर्चा मानें।",
        )}
      </small>
      {entries.some((r) => r?.doseLog) && (
        <label className="report-controls">
          <input
            type="checkbox"
            checked={share}
            onChange={(e) => setShare(e.target.checked)}
          />
          {t(
            "Include medication list and dose notes in exports",
            "साझा प्रति में दवाएँ और खुराक जोड़ें",
          )}
        </label>
      )}
      {days.map((d, i) => {
        const r = entries[i];
        return (
          <div key={d} className="doseDay">
            <b>{d}</b>
            <div>
              {t("Medication", "दवा")} {tr(r?.meds)} · {t("Inhaler", "इनहेलर")}{" "}
              {tr(r?.inhaler)} · {t("Rescue uses", "राहत उपयोग")} {tr(r?.uses)}
            </div>
            {r?.doseLog && (
              <p className={share ? "" : "report-controls"}>{r.doseLog}</p>
            )}
          </div>
        );
      })}
      <h3>
        {t(
          "Tests to discuss with your clinician",
          "डॉक्टर से इन जाँचों पर चर्चा करें",
        )}
      </h3>
      <p>
        {t(
          "Ask which results are already on file. These are not weekly test orders.",
          "पहले से हुई जाँचें डॉक्टर को दिखाएँ। ये साप्ताहिक जाँच के आदेश नहीं हैं।",
        )}
      </p>
      <ul>
        <li>
          {t(
            "Complete blood count (CBC) · checks for anaemia or excess red blood cells.",
            "सीबीसी · खून की कमी या लाल रक्त कोशिकाओं की अधिकता।",
          )}
        </li>
        <li>
          {t(
            "Spirometry (PFT) · checks airflow and helps confirm COPD.",
            "स्पाइरोमेट्री · वायु प्रवाह और सीओपीडी की पुष्टि।",
          )}
        </li>
        <li>
          {t(
            "Chest X-ray · helps assess other causes of breathing symptoms.",
            "छाती का एक्स-रे · साँस की समस्या के अन्य कारण।",
          )}
        </li>
        <li>
          {t(
            "Sputum culture · ask about this for persistent or recurrent infection.",
            "बलगम कल्चर · बार-बार या लगातार संक्रमण में चर्चा करें।",
          )}
        </li>
        <li>
          {t(
            "Arterial blood gas · ask if repeated low oxygen readings need further assessment.",
            "धमनी रक्त गैस · बार-बार कम ऑक्सीजन पर डॉक्टर से पूछें।",
          )}
        </li>
      </ul>
      <a
        href="https://www.nice.org.uk/guidance/ng115/chapter/Recommendations"
        className="report-controls"
      >
        NICE · COPD NG115
      </a>
    </div>
  );
}
