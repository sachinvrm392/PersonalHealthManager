import { useState, useId } from "react";
import {
  ChevronDown,
  FlaskConical,
  ScanLine,
  Wind,
  Activity,
} from "lucide-react";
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
      <TestGuide key={date} t={t} />
      <a
        href="https://www.nice.org.uk/guidance/ng115/chapter/Recommendations"
        className="report-controls"
      >
        NICE · COPD NG115
      </a>
    </div>
  );
}

function TestGuide({ t }: { t: T }) {
  const id = useId();
  const [open, setOpen] = useState<number[]>([]);
  const tests = [
    {
      icon: FlaskConical,
      name: t("Complete blood count (CBC)", "खून की जाँच (CBC)"),
      place: t("Pathology lab", "पैथोलॉजी लैब"),
      why: t(
        "Checks for anaemia or a high red blood cell count.",
        "खून की कमी या लाल रक्त कोशिकाओं की अधिक संख्या की जाँच।",
      ),
      what: t(
        "A technician draws blood from your arm.",
        "बाँह से खून का नमूना लिया जाता है।",
      ),
      ask: t(
        "If other blood tests are booked too, ask whether you need to fast.",
        "साथ में अन्य जाँचें हों तो पूछें कि खाली पेट आना है या नहीं।",
      ),
      url: "https://medlineplus.gov/lab-tests/complete-blood-count-cbc/",
    },
    {
      icon: FlaskConical,
      name: t("Sputum culture", "बलगम कल्चर"),
      place: t("Microbiology lab", "माइक्रोबायोलॉजी लैब"),
      why: t(
        "Looks for germs when a chest infection persists or returns.",
        "बार-बार या लंबे संक्रमण में कीटाणुओं की पहचान।",
      ),
      what: t(
        "The lab needs mucus coughed up from your chest, not saliva.",
        "छाती से खाँसकर निकला बलगम चाहिए, लार नहीं।",
      ),
      ask: t(
        "Get the lab’s sample cup and ask when and where to collect and deliver the sample.",
        "लैब से डिब्बा लें। नमूना कब और कहाँ लेना और देना है, पूछें।",
      ),
      url: "https://medlineplus.gov/lab-tests/sputum-culture/",
    },
    {
      icon: ScanLine,
      name: t("Chest X-ray", "छाती का एक्स-रे"),
      place: t("Radiology department", "रेडियोलॉजी विभाग"),
      why: t(
        "Helps check for other causes of breathing symptoms.",
        "साँस की परेशानी के अन्य कारण देखने में मदद।",
      ),
      what: t(
        "A technician positions you for chest images and may ask you to briefly hold your breath.",
        "तकनीशियन छाती की तस्वीर लेते समय थोड़ी देर साँस रोकने को कह सकते हैं।",
      ),
      ask: t(
        "Bring prior chest images if available. Tell the team before imaging if pregnancy is possible.",
        "पुराने एक्स-रे हों तो लाएँ। गर्भावस्था की संभावना हो तो पहले बताएँ।",
      ),
      url: "https://www.radiologyinfo.org/en/info/chestrad",
    },
    {
      icon: Wind,
      name: t("Spirometry (PFT)", "स्पाइरोमेट्री (PFT)"),
      place: t("Lung function lab", "फेफड़ों की जाँच केंद्र"),
      why: t(
        "Measures how much and how quickly you can breathe out.",
        "आप कितनी हवा कितनी तेजी से छोड़ सकते हैं, यह मापता है।",
      ),
      what: t(
        "You blow into a mouthpiece several times with coaching.",
        "कर्मचारी के निर्देश पर कई बार माउथपीस में फूँकते हैं।",
      ),
      ask: t(
        "Ask which inhalers to use on test day. Only pause one if your care team instructs you to.",
        "जाँच के दिन कौन सा इनहेलर लें, पूछें। डॉक्टर के कहने पर ही रोकें।",
      ),
      url: "https://www.nhs.uk/tests-and-treatments/spirometry/",
    },
    {
      icon: Activity,
      name: t("Arterial blood gas (ABG)", "धमनी रक्त गैस (ABG)"),
      place: t("Hospital respiratory team", "अस्पताल का श्वसन विभाग"),
      why: t(
        "Checks blood oxygen and carbon dioxide when your clinician needs more detail.",
        "खून में ऑक्सीजन और कार्बन डाइऑक्साइड का स्तर मापता है।",
      ),
      what: t(
        "A trained clinician takes an arterial blood sample.",
        "प्रशिक्षित स्वास्थ्यकर्मी धमनी से खून लेते हैं।",
      ),
      ask: t(
        "Ask your clinician where and how soon to go. Tell the team if you use oxygen.",
        "डॉक्टर से पूछें कहाँ और कब जाएँ। ऑक्सीजन लेते हैं तो बताएँ।",
      ),
      url: "https://www.nice.org.uk/guidance/ng115/chapter/Recommendations",
    },
  ];
  return (
    <section className="testGuide">
      <h3>
        {t(
          "Tests to discuss with your clinician",
          "डॉक्टर से इन जाँचों पर चर्चा करें",
        )}
      </h3>
      <p>
        {t(
          "This guide is not a test order. Show your doctor any recent results and ask which tests you need and when.",
          "यह जाँच का आदेश नहीं है। डॉक्टर को पुरानी रिपोर्ट दिखाएँ और पूछें कौन सी जाँच कब करानी है।",
        )}
      </p>
      <button
        type="button"
        className="report-controls"
        onClick={() =>
          setOpen(open.length === tests.length ? [] : tests.map((_, i) => i))
        }
      >
        {open.length === tests.length
          ? t("Collapse all", "सभी बंद करें")
          : t("Show all details", "सभी विवरण दिखाएँ")}
      </button>
      {tests.map(({ name, place, why, what, ask, icon: Icon, url }, i) => {
        const active = open.includes(i);
        return (
          <div className="testBox" key={i}>
            <button
              type="button"
              className="report-controls"
              aria-expanded={active}
              aria-controls={id + i}
              onClick={() =>
                setOpen(active ? open.filter((n) => n !== i) : [...open, i])
              }
            >
              <Icon aria-hidden />
              <span>
                {name}
                <small>{place}</small>
              </span>
              <ChevronDown aria-hidden />
            </button>
            <div
              id={id + i}
              className={active ? "testBody" : "testBody folded"}
            >
              <b className="testPrint">
                {name} · {place}
              </b>
              {[
                [t("Why", "क्यों"), why],
                [t("What happens", "क्या होता है"), what],
                [t("Before you go", "जाने से पहले"), ask],
              ].map(([label, text]) => (
                <p key={label}>
                  <strong>{label}</strong> · {text}
                </p>
              ))}
              <a className="report-controls" href={url}>
                {t("Patient information", "अधिक जानकारी")} ·{" "}
                {new URL(url).hostname}
              </a>
            </div>
          </div>
        );
      })}
      <p>
        <b>{t("After the test", "जाँच के बाद")}</b> ·{" "}
        {t(
          "Ask when the result will be ready and who will review it. Add a copy in Daily check-in → Reports.",
          "रिपोर्ट कब मिलेगी और कौन देखेगा, पूछें। दैनिक जाँच → रिपोर्ट में जोड़ें।",
        )}
      </p>
    </section>
  );
}
