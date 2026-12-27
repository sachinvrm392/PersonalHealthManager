"use client";
import { useEffect, useState } from "react";
import { Brand, ThemeSwitch } from "../Brand";
import { Globe, ArrowLeft, Wind, Activity } from "lucide-react";
import "../welcome.css";
import { Program } from "./Program";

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
        <article>
          <h3>
            <Wind />
            {t("01 · Asthma", "01 · अस्थमा (दमा)")}
          </h3>
          <h2>{t("Symptoms can come and go", "लक्षण कभी बढ़ते हैं, कभी घटते हैं")}</h2>
          <p>
            {t(
              "In asthma, the airways swell and the muscles around them tighten. You may notice wheezing, coughing, a tight chest or shortness of breath.",
              "अस्थमा में साँस की नलियों में सूजन आती है और उनके आसपास की मांसपेशियाँ कस जाती हैं। खाँसी, सीटी जैसी आवाज़, सीने में जकड़न या साँस फूलना हो सकता है।",
            )}
          </p>
          <p>
            <b>{t("What to note · ", "क्या लिखें · ")}</b>
            {t(
              "When did symptoms start? Did they wake you at night or follow exposure to dust, smoke or cold air?",
              "लक्षण कब शुरू हुए? क्या रात में नींद खुली या धूल, धुएँ या ठंडी हवा के संपर्क के बाद परेशानी हुई?",
            )}
          </p>
          <a href="https://www.who.int/news-room/fact-sheets/detail/asthma">
            {t("WHO guide to asthma", "WHO की अस्थमा जानकारी")} ↗
          </a>
        </article>
        <article>
          <h3>
            <Activity />
            {t("02 · COPD", "02 · सीओपीडी")}
          </h3>
          <h2>
            {t(
              "Breathing difficulties often persist",
              "साँस लेने की परेशानी बनी रह सकती है",
            )}
          </h2>
          <p>
            {t(
              "Chronic obstructive pulmonary disease (COPD) limits airflow through the lungs. You may become breathless during everyday activities or have a lasting cough, sometimes with mucus.",
              "क्रॉनिक ऑब्सट्रक्टिव पल्मोनरी डिज़ीज़ (सीओपीडी) में फेफड़ों में हवा का बहाव कम हो जाता है। रोज़ के काम करते समय साँस फूल सकती है या लंबे समय तक खाँसी रह सकती है, कभी-कभी बलगम के साथ।",
            )}
          </p>
          <p>
            <b>{t("What to note · ", "क्या लिखें · ")}</b>
            {t(
              "Compare today with a usual day. Is walking harder? Has your cough or mucus changed? If symptoms worsen, follow your action plan and contact your care team.",
              "सामान्य दिन से तुलना करें। क्या चलना कठिन हुआ है? खाँसी या बलगम में बदलाव आया है? लक्षण बढ़ें तो अपनी कार्ययोजना का पालन करें और डॉक्टर से संपर्क करें।",
            )}
          </p>
          <a href="https://www.who.int/news-room/fact-sheets/detail/chronic-obstructive-pulmonary-disease-%28COPD%29">
            {t("WHO guide to COPD", "WHO की सीओपीडी जानकारी")} ↗
          </a>
        </article>
        <article className="accent">
          {t(
            "Symptoms can overlap. A clinician may use a breathing test called spirometry to help identify the cause.",
            "दोनों के लक्षण मिलते-जुलते हो सकते हैं। कारण जानने के लिए डॉक्टर स्पाइरोमेट्री नाम की साँस की जाँच कर सकते हैं।",
          )}
        </article>
        <Program t={t} />
      </main>
    </div>
  );
}
