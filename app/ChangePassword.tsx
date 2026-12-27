import { useState, type FormEvent } from "react";
import { db } from "./model";

export default function ChangePassword({
  user,
  t,
}: {
  user: { id: string; email?: string };
  t: (a: string, b: string) => string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !user.email || !db) return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const current = String(values.get("current"));
    const next = String(values.get("new"));
    if (next !== values.get("confirm"))
      return setMessage(
        t("New passwords do not match.", "दोनों नए पासवर्ड मेल नहीं खाते।"),
      );
    if (current === next)
      return setMessage(t("Choose a different password.", "अलग पासवर्ड चुनें।"));
    setBusy(true);
    setMessage("");
    const failure = t(
      "Could not change password. Check your connection and sign in again.",
      "पासवर्ड नहीं बदला। कनेक्शन जाँचें और फिर लॉग इन करें।",
    );
    try {
      const verified = await db.auth.signInWithPassword({
        email: user.email,
        password: current,
      });
      if (verified.error || verified.data.user?.id !== user.id) {
        setMessage(
          verified.error?.code === "invalid_credentials"
            ? t("Current password is incorrect.", "वर्तमान पासवर्ड गलत है।")
            : failure,
        );
        return;
      }
      const { error } = await db.auth.updateUser({
        current_password: current,
        password: next,
      });
      if (error) {
        setMessage(
          error.code === "weak_password"
            ? t("Choose a stronger password.", "अधिक मज़बूत पासवर्ड चुनें।")
            : failure,
        );
        return;
      }
      form.reset();
      setMessage(t("Password changed successfully.", "पासवर्ड बदल गया है।"));
    } catch {
      setMessage(failure);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="passwordChange"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          e.currentTarget.querySelector("form")?.reset();
          setMessage("");
        }
      }}
    >
      <summary>{t("Change password", "पासवर्ड बदलें")}</summary>
      <form onSubmit={submit} onInput={() => setMessage("")}>
        <input hidden readOnly autoComplete="username" value={user.email} />
        <label>
          {t("Current password", "वर्तमान पासवर्ड")}
          <input
            name="current"
            type="password"
            autoComplete="current-password"
            required
            disabled={busy}
          />
        </label>
        <label>
          {t("New password", "नया पासवर्ड")}
          <input
            name="new"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            disabled={busy}
          />
        </label>
        <small>{t("Use at least 8 characters.", "कम से कम 8 अक्षर लिखें।")}</small>
        <label>
          {t("Confirm new password", "नया पासवर्ड दोहराएँ")}
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            disabled={busy}
          />
        </label>
        <button type="submit" className="primary" disabled={busy}>
          {busy
            ? t("Updating…", "बदल रहे हैं…")
            : t("Update password", "पासवर्ड अपडेट करें")}
        </button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
