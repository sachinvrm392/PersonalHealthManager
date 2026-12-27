import { useState } from "react";
import { day } from "./model";

type Dose = {
  name: string;
  dose: string;
  timing: string;
  start: string;
  end: string;
  id: string;
};
type Props = { items?: Dose[]; t: (en: string, hi: string) => string };

export function PrescriptionEditor({ items = [], t }: Props) {
  const [list, setList] = useState(items);
  return (
    <fieldset>
      <legend>{t("Prescribed schedule", "पर्चे की समय-सारणी")}</legend>
      <small>
        {t(
          "Copy fixed daily instructions exactly from your pulmonologist’s prescription. Use separate entries for different doses or times. For a single date, set both dates to that day. Keep as-needed medicines in the notes above.",
          "डॉक्टर के पर्चे से रोज़ की दवा ज्यों की त्यों लिखें। अलग खुराक या समय के लिए अलग प्रविष्टि बनाएँ। एक दिन के लिए दोनों तारीखें समान रखें। ज़रूरत पर ली जाने वाली दवा ऊपर लिखें।",
        )}
      </small>
      <input
        type="hidden"
        name="prescribedSchedule"
        value={JSON.stringify(list)}
      />
      {list.map((item) => (
        <article key={item.id}>
          {(["name", "dose", "timing", "start", "end"] as const).map(
            (key, i) => (
              <label key={key}>
                {
                  [
                    t("Medicine and strength", "दवा और शक्ति"),
                    t("Prescribed dose and route", "खुराक और लेने का तरीका"),
                    t("Timing and instructions", "समय और निर्देश"),
                    t("First day", "पहला दिन"),
                    t("Last day (inclusive)", "अंतिम दिन सहित"),
                  ][i]
                }
                <input
                  required
                  type={i >= 3 ? "date" : "text"}
                  pattern={i < 3 ? ".*\\S.*" : undefined}
                  maxLength={180}
                  min={key === "end" ? item.start : undefined}
                  value={item[key]}
                  onChange={(e) =>
                    setList(
                      list.map((x) =>
                        x === item ? { ...x, [key]: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
            ),
          )}
          <button
            type="button"
            onClick={() => setList(list.filter((x) => x !== item))}
          >
            {t("Remove entry", "हटाएँ")}
          </button>
        </article>
      ))}
      <button
        type="button"
        onClick={() =>
          setList([
            ...list,
            {
              id: crypto.randomUUID(),
              name: "",
              dose: "",
              timing: "",
              start: "",
              end: "",
            },
          ])
        }
      >
        {t("Add prescribed medicine", "पर्चे की दवा जोड़ें")}
      </button>
    </fieldset>
  );
}

export function Upcoming({
  items = [],
  t,
  share,
  setShare,
  exportable,
}: Props & {
  share: boolean;
  setShare: (b: boolean) => void;
  exportable: boolean;
}) {
  const dates = Array.from({ length: 7 }, (_, i) => day(-i - 1));
  if (!items.length) return null;
  return (
    <div className="medicationList upcoming">
      <h3>{t("Next 7 days · Starting tomorrow", "अगले 7 दिन · कल से")}</h3>
      <small>
        {dates[0]} – {dates[6]} ·{" "}
        {t(
          "India time · Entered by you. Verify against your current prescription.",
          "भारतीय समय · आपकी प्रविष्टियाँ। वर्तमान पर्चे से मिलाएँ।",
        )}
      </small>
      {exportable && items.length > 0 && (
        <label className="report-controls">
          <input
            type="checkbox"
            checked={share}
            onChange={(e) => setShare(e.target.checked)}
          />
          {t(
            "Include schedule, medication list and dose notes in exports",
            "साझा प्रति में समय-सारणी, दवाएँ और खुराक जोड़ें",
          )}
        </label>
      )}
      <div className={exportable && !share ? "report-controls" : ""}>
        {dates.map((date) => {
          const scheduled = items.filter(
            (x) => x.start <= date && x.end >= date,
          );
          return (
            <div className="doseDay" key={date}>
              <b>{date}</b>
              {scheduled.length ? (
                scheduled.map((x) => (
                  <p key={x.id}>
                    <strong>{x.name}</strong> · {x.dose}
                    <br />
                    {x.timing}
                  </p>
                ))
              ) : (
                <div>{t("No schedule entered", "समय दर्ज नहीं है")}</div>
              )}
            </div>
          );
        })}
      </div>
      <small>
        {t(
          "A blank day does not mean skip a dose. Check with your prescriber if instructions are unclear.",
          "खाली दिन का मतलब खुराक छोड़ना नहीं है। निर्देश अस्पष्ट हों तो डॉक्टर से पूछें।",
        )}
      </small>
    </div>
  );
}
