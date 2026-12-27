"use client";
import { useEffect, useState } from "react";
import { Brand, ThemeSwitch } from "../Brand";
import { Globe, ArrowLeft } from "lucide-react";
import "../welcome.css";
import GuideContent from "./GuideContent";

export default function Guide() {
  const [hi, setHi] = useState(false);
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  useEffect(() => {
    setHi(localStorage.phmHindi === "true");
  }, []);
  useEffect(() => {
    document.documentElement.lang = hi ? "hi" : "en";
    document.title =
      t("Asthma & COPD", "अस्थमा और सीओपीडी") + " | BreatheWell COPD";
  }, [hi]);
  return (
    <div className="welcome guide">
      <nav>
        <a className="wordmark" href="/">
          <Brand />
        </a>
        <div>
          <ThemeSwitch hi={hi} />
          <button
            onClick={() => {
              localStorage.phmHindi = String(!hi);
              setHi(!hi);
            }}
          >
            <Globe />
            {t("हिंदी", "English")}
          </button>
        </div>
      </nav>
      <main>
        <a href="/">
          <ArrowLeft />
          {t("Back to BreatheWell", "वापस जाएँ")}
        </a>
        <h1>{t("Asthma & COPD", "अस्थमा और सीओपीडी")}</h1>
        <GuideContent t={t} />
      </main>
    </div>
  );
}
