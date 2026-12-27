import { useState } from "react";
import { db } from "./model";

const types = [
  ["Complete blood count (CBC)", "कम्प्लीट ब्लड काउंट (CBC)"],
  ["Liver function test (LFT)", "लिवर फंक्शन टेस्ट (LFT)"],
  ["Kidney function test (KFT)", "किडनी फंक्शन टेस्ट (KFT)"],
  ["Blood sugar (glucose or HbA1c)", "ब्लड शुगर (ग्लूकोज़ या HbA1c)"],
  ["Other pathology", "अन्य पैथोलॉजी"],
  ["Spirometry / lung function (PFT)", "स्पाइरोमेट्री / फेफड़ों की जाँच (PFT)"],
  ["Chest X-ray", "छाती का एक्स-रे"],
  ["HRCT report or image", "HRCT रिपोर्ट या तस्वीर"],
  ["Arterial blood gas (ABG)", "आर्टेरियल ब्लड गैस (ABG)"],
  ["Alpha-1 antitrypsin (AAT)", "अल्फा-1 एंटीट्रिप्सिन (AAT)"],
  ["Sputum test or culture", "बलगम की जाँच या कल्चर"],
  ["Chest CT", "छाती का CT"],
  ["Oxygen assessment or overnight oximetry", "ऑक्सीजन आकलन या रात की ऑक्सीमेट्री"],
  ["Six-minute walk test", "छह मिनट की पैदल चाल जाँच"],
  ["ECG (electrocardiogram)", "ECG (इलेक्ट्रोकार्डियोग्राम)"],
  ["Echocardiogram (heart ultrasound)", "इकोकार्डियोग्राम (दिल का अल्ट्रासाउंड)"],
  ["Sleep study", "नींद की जाँच"],
  ["Other report", "अन्य रिपोर्ट"],
] as const;

export const reportsBucket = () => db.storage.from("check-in-reports");
export type CheckInReport = {
  localFile?: File;
  id: string;
  category: number;
  name: string;
};
export type PendingReport = CheckInReport & { file: File };

export function ReportList({
  reports,
  t,
  remove,
}: {
  reports?: CheckInReport[];
  t: (en: string, hi: string) => string;
  remove?: (id: string) => void;
}) {
  const [error, setError] = useState(false);
  if (!reports?.length) return null;
  async function download(report: CheckInReport) {
    setError(false);
    try {
      const { data, error } = report.localFile
        ? { data: report.localFile, error: null }
        : await reportsBucket().download(report.id);
      if (error || !data) throw error;
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = report.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setError(true);
    }
  }
  return (
    <div>
      <h4>{t("Attached reports", "संलग्न रिपोर्ट")}</h4>
      <ul>
        {reports.map((report) => (
          <li key={report.id}>
            {types[report.category] &&
              t(types[report.category][0], types[report.category][1])}{" "}
            · {report.name}
            {"file" in report ? null : (
              <button type="button" onClick={() => download(report)}>
                {t("Download", "डाउनलोड")}
              </button>
            )}
            {remove && (
              <button type="button" onClick={() => remove(report.id)}>
                {t("Remove", "हटाएँ")}
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert">
          {t(
            "Could not download the report. Please try again.",
            "रिपोर्ट डाउनलोड नहीं हुई। फिर कोशिश करें।",
          )}
        </p>
      )}
    </div>
  );
}

const groups = [
  ["Lung function and oxygen", "फेफड़ों की कार्यक्षमता और ऑक्सीजन", [5, 8, 12, 13]],
  ["Chest imaging", "छाती की इमेजिंग", [6, 7, 11]],
  ["Laboratory and pathology", "लैब और पैथोलॉजी", [0, 1, 2, 3, 9, 10, 4]],
  [
    "Heart, sleep and other reports",
    "दिल, नींद और अन्य रिपोर्ट",
    [14, 15, 16, 17],
  ],
] as const;

export function ReportPicker({
  t,
  onPick,
  remaining,
  reports,
  disabled,
}: {
  t: (en: string, hi: string) => string;
  onPick: (reports: PendingReport[]) => void;
  remaining: number;
  reports: CheckInReport[];
  disabled: boolean;
}) {
  const [error, setError] = useState("");
  function pick(event: React.ChangeEvent<HTMLInputElement>, category: number) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    setError("");
    if (files.length > remaining) {
      setError(
        t(
          "A check-in can hold up to 8 files. Choose fewer files or remove one first.",
          "एक जाँच में 8 फ़ाइलें तक जोड़ सकते हैं। कम फ़ाइलें चुनें या कोई फ़ाइल हटाएँ।",
        ),
      );
      return;
    }
    if (
      files.some(
        (file) =>
          !["application/pdf", "image/jpeg", "image/png"].includes(file.type) ||
          file.size === 0 ||
          file.size > 10 * 1024 * 1024,
      )
    ) {
      setError(
        t(
          "Choose a PDF, JPEG or PNG up to 10 MB per file.",
          "हर फ़ाइल PDF, JPEG या PNG हो और 10 MB तक हो।",
        ),
      );
      return;
    }
    onPick(
      files.map((file) => ({
        id: crypto.randomUUID(),
        category,
        name: file.name,
        file,
      })),
    );
  }

  return (
    <div className="report-picker">
      <p>
        {t(
          "Add reports you already have. You can skip this step.",
          "आपके पास जो रिपोर्ट हैं, उन्हें जोड़ें। यह चरण छोड़ भी सकते हैं।",
        )}
      </p>
      <small>
        {t(
          "PDF, JPEG or PNG · 10 MB per file",
          "PDF, JPEG या PNG · हर फ़ाइल 10 MB तक",
        )}{" "}
        · {8 - remaining}/8 {t("selected", "चुनी गईं")}
      </small>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {groups.map(([en, hi, categories]) => (
        <section key={en} className="report-group">
          <h3>{t(en, hi)}</h3>
          <div className="report-grid">
            {categories.map((category) => {
              const name = t(types[category][0], types[category][1]);
              const selected = reports.filter(
                (report) => report.category === category,
              ).length;
              return (
                <div className="report-card" key={category}>
                  <h4>{name}</h4>
                  {selected > 0 && (
                    <small role="status">
                      {selected} {t("attached", "संलग्न")}
                    </small>
                  )}
                  <label className="report-upload">
                    {t("Choose files", "फ़ाइलें चुनें")}
                    <input
                      className="sr-only"
                      aria-label={t("Upload", "अपलोड करें") + " " + name}
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={disabled || remaining <= 0}
                      onChange={(event) => pick(event, category)}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
