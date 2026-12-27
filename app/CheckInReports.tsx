import { useState } from "react";
import { db } from "./model";

const types = [
  ["CBC", "CBC"],
  ["LFT", "LFT"],
  ["KFT", "KFT"],
  ["Blood sugar (glucose or HbA1c)", "ब्लड शुगर (ग्लूकोज़ या HbA1c)"],
  ["Other pathology", "अन्य पैथोलॉजी"],
  ["PFT report or image", "PFT रिपोर्ट या तस्वीर"],
  ["Chest X-ray", "छाती का एक्स-रे"],
  ["HRCT report or image", "HRCT रिपोर्ट या तस्वीर"],
] as const;

export const reportsBucket = () => db.storage.from("check-in-reports");
export type CheckInReport = { id: string; category: number; name: string };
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
      const { data, error } = await reportsBucket().download(report.id);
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

export function ReportPicker({
  t,
  onPick,
  remaining,
  disabled,
}: {
  t: (en: string, hi: string) => string;
  onPick: (reports: PendingReport[]) => void;
  remaining: number;
  disabled: boolean;
}) {
  const [category, setCategory] = useState(0);
  const [error, setError] = useState("");
  return (
    <fieldset disabled={disabled || remaining === 0}>
      <legend>
        {t("Medical reports (optional)", "मेडिकल रिपोर्ट (वैकल्पिक)")}
      </legend>
      <small>
        {t(
          "PDF, JPEG or PNG up to 10 MB each. Up to 8 files per check-in. Reports are saved to your account.",
          "PDF, JPEG या PNG, हर फ़ाइल 10 MB तक। हर जाँच में 8 फ़ाइलें तक। रिपोर्ट आपके खाते में सहेजी जाती हैं।",
        )}
      </small>
      <label>
        {t("Report type", "रिपोर्ट का प्रकार")}
        <select
          value={category}
          onChange={(event) => setCategory(Number(event.target.value))}
        >
          {types.map(([en, hi], index) => (
            <option value={index} key={en}>
              {t(en, hi)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Add report files", "रिपोर्ट फ़ाइलें जोड़ें")}
        <input
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files || []);
            event.currentTarget.value = "";
            setError("");
            if (files.length > remaining) {
              setError(
                t(
                  "Choose fewer files. A check-in can hold up to 8.",
                  "कम फ़ाइलें चुनें। एक जाँच में 8 फ़ाइलें तक जोड़ सकते हैं।",
                ),
              );
              return;
            }
            if (
              files.some(
                (file) =>
                  !["application/pdf", "image/jpeg", "image/png"].includes(
                    file.type,
                  ) ||
                  !file.size ||
                  file.size > 10 * 1024 * 1024,
              )
            ) {
              setError(
                t(
                  "Choose a PDF, JPEG or PNG between 1 byte and 10 MB.",
                  "1 बाइट से 10 MB तक की PDF, JPEG या PNG चुनें।",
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
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
