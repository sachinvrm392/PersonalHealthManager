import { useState } from "react";
import { db } from "./model";

export default function EmailAuth({ t, signup, setSignup }) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [email, setEmail] = useState("");
  const messages = {
    mismatch: t("Passwords do not match.", "पासवर्ड मेल नहीं खाते।"),
    sent: t(
      "Check your inbox and spam folder for the confirmation link. If you already have an account, sign in.",
      "पुष्टि के लिंक के लिए इनबॉक्स और स्पैम देखें। पहले से खाता है तो साइन इन करें।",
    ),
    email_not_confirmed: t(
      "Confirm your email before signing in.",
      "पहले ईमेल की पुष्टि करें।",
    ),
    invalid_credentials: t(
      "Check your email address and password.",
      "ईमेल और पासवर्ड जाँचें।",
    ),
    weak_password: t("Choose a stronger password.", "अधिक सुरक्षित पासवर्ड चुनें।"),
    user_already_exists: t(
      "Try signing in with this email.",
      "इस ईमेल से साइन इन करें।",
    ),
    limit: t(
      "Too many attempts. Please wait before retrying.",
      "कुछ समय बाद फिर प्रयास करें।",
    ),
    failed: t(
      "Could not complete this request. Check your email address and connection, then retry.",
      "ईमेल और कनेक्शन जाँचकर फिर प्रयास करें।",
    ),
  };
  async function submit(event) {
    event.preventDefault();
    if (pending || !db) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password"));
    if (signup && password !== fields.get("confirm"))
      return setStatus("mismatch");
    setPending(true);
    setStatus("");
    try {
      const credentials = { email: email.trim(), password };
      const { data, error } = signup
        ? await db.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin },
          })
        : await db.auth.signInWithPassword(credentials);
      if (error) {
        setStatus(error.status === 429 ? "limit" : error.code || "failed");
        return;
      }
      if (data.session) {
        location.replace(
          location.origin +
            (new URLSearchParams(location.search).get("demo") === "1"
              ? "/?demo=1"
              : ""),
        );
        return;
      }
      setSignup(false);
      setStatus("sent");
    } catch {
      setStatus("failed");
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      key={String(signup)}
      onSubmit={submit}
      style={{ maxWidth: 520, margin: "20px auto" }}
    >
      <h2>
        {signup
          ? t("Create your account", "खाता बनाएँ")
          : t("Sign in", "साइन इन करें")}
      </h2>
      {signup && (
        <p>
          {t(
            "15-day free trial. Your account starts with an empty health record.",
            "15 दिन निःशुल्क। आपका स्वास्थ्य रिकॉर्ड खाली शुरू होगा।",
          )}
        </p>
      )}
      <fieldset disabled={pending}>
        <label>
          {t("Email address", "ईमेल पता")}
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          {t("Password", "पासवर्ड")}
          <input
            required
            name="password"
            type="password"
            minLength={signup ? 8 : 1}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        {signup && (
          <>
            <small>
              {t("Use at least 8 characters.", "कम से कम 8 अक्षर लिखें।")}
            </small>
            <label>
              {t("Confirm password", "पासवर्ड दोहराएँ")}
              <input
                required
                name="confirm"
                type="password"
                autoComplete="new-password"
              />
            </label>
          </>
        )}
        {status && (
          <p role="status" className="notice">
            {messages[status] || messages.failed}
          </p>
        )}
        <button className="primary" disabled={!db}>
          {pending
            ? t("Please wait…", "प्रतीक्षा करें…")
            : signup
              ? t("Create account", "खाता बनाएँ")
              : t("Sign in", "साइन इन करें")}
        </button>
        <button
          type="button"
          onClick={() => {
            setSignup(!signup);
            setStatus("");
          }}
        >
          {signup
            ? t("Already registered? Sign in", "पहले से खाता है? साइन इन करें")
            : t("New here? Sign up", "नया खाता बनाएँ")}
        </button>
      </fieldset>
      {!db && <p>{t("Supabase is unavailable.", "Supabase उपलब्ध नहीं है।")}</p>}
    </form>
  );
}
