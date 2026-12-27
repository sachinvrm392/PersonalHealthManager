import { Brand, ThemeSwitch } from "./Brand";
import { useState } from "react";
import {
  Globe,
  ArrowRight,
  ClipboardCheck,
  ChartSpline,
  FileHeart,
  Phone,
} from "lucide-react";
import EmailAuth from "./EmailAuth";
import "./welcome.css";

export default function Landing({ hi, language, t }) {
  const [signup, setSignup] = useState<boolean | null>(null);
  const features = [
    [
      ClipboardCheck,
      t("Daily check-ins", "दैनिक जाँच"),
      t(
        "Record symptoms, oxygen levels and inhaler use in one place.",
        "लक्षण, ऑक्सीजन और इनहेलर का उपयोग दर्ज करें।",
      ),
    ],
    [
      ChartSpline,
      t("Breathing trends", "साँस में बदलाव"),
      t(
        "Compare today’s readings with the past week or month.",
        "आज के माप की तुलना पिछले सप्ताह या महीने से करें।",
      ),
    ],
    [
      FileHeart,
      t("Visit summaries", "डॉक्टर के लिए सारांश"),
      t(
        "Print a weekly record to discuss with your doctor.",
        "डॉक्टर से चर्चा के लिए साप्ताहिक रिपोर्ट प्रिंट करें।",
      ),
    ],
  ] as const;
  return (
    <div className="welcome">
      <nav>
        <button className="wordmark" onClick={() => setSignup(null)}>
          <Brand />
        </button>
        <div>
          <ThemeSwitch hi={hi} />
          <button
            onClick={() => {
              language(!hi);
              localStorage.phmHindi = JSON.stringify(!hi);
            }}
          >
            <Globe />
            {hi ? "English" : "हिंदी"}
          </button>
          <button onClick={() => setSignup(false)}>
            {t("Sign in", "साइन इन")}
          </button>
          <button className="primary" onClick={() => setSignup(true)}>
            {t("Sign up", "खाता बनाएँ")}
          </button>
        </div>
      </nav>
      <div className="intro">
        {signup === null ? (
          <div className="copy">
            <div className="eyebrow">
              {t("Daily COPD care", "दैनिक COPD देखभाल")}
            </div>
            <h1>
              {t("Get to know", "अपनी साँस को")}
              <br />
              <em>{t("your breathing.", "बेहतर समझें।")}</em>
            </h1>
            <p>
              {t(
                "Track your COPD symptoms, see what’s changed and bring a clear picture of your week to your next appointment.",
                "COPD के लक्षण दर्ज करें, बदलाव देखें और अगली मुलाकात में अपने डॉक्टर से पूरे सप्ताह की जानकारी साझा करें।",
              )}
            </p>
            <button className="primary" onClick={() => setSignup(true)}>
              {t("Start your 15-day free trial", "15 दिन निःशुल्क शुरू करें")}
              <ArrowRight />
            </button>
            <div>
              <a href="/asthma-copd">
                {t("About asthma & COPD", "अस्थमा और सीओपीडी के बारे में")}{" "}
                <ArrowRight />
              </a>
            </div>
            <div className="returning">
              {t("Already have an account?", "पहले से खाता है?")}{" "}
              <button onClick={() => setSignup(false)}>
                {t("Sign in", "साइन इन")}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button onClick={() => setSignup(null)}>
              ← {t("Home", "होम")}
            </button>
            <EmailAuth t={t} signup={signup} setSignup={setSignup} />
          </div>
        )}
        <img src="/morning.webp" alt="" />
      </div>
      <div className="benefits">
        {features.map(([Icon, title, text]) => (
          <section key={title}>
            <Icon />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </section>
        ))}
      </div>
      <footer>
        <a href="tel:112">
          <Phone />
          {t("Emergency help in India · 112", "भारत में आपात सहायता · 112")}
        </a>
      </footer>
    </div>
  );
}
