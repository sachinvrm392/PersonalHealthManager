import { useState } from "react";

export function Program({ t }: { t: (a: string, b: string) => string }) {
  const [play, setPlay] = useState(false);
  const [step, setStep] = useState(0);
  const [choice, choose] = useState(-1);
  const lessons = [
    [
      t("Inside the lungs", "फेफड़ों के अंदर"),
      t(
        "Air moves through branching tubes into tiny air sacs. In chronic bronchitis, swollen airways and thick mucus leave less room for air. In emphysema, damage to air sacs makes it harder to breathe out. Both can occur together.",
        "हवा नलियों से छोटी वायु थैलियों तक जाती है। क्रॉनिक ब्रोंकाइटिस में सूजन और गाढ़ा बलगम हवा का रास्ता सँकरा करते हैं। एम्फ़ाइसीमा में वायु थैलियों को नुकसान से साँस छोड़ना कठिन होता है। दोनों साथ हो सकते हैं।",
      ),
    ],
    [
      t("Risk and diagnosis", "जोखिम और जाँच"),
      t(
        "Tobacco smoke, cooking smoke, air pollution and workplace dust can damage lungs over time. COPD can also affect people who have never smoked. Tell your clinician about exposures and changes in daily activities. Spirometry measures how much air you blow out and how quickly. An oxygen reading alone cannot diagnose COPD.",
        "तंबाकू और चूल्हे का धुआँ, प्रदूषण और काम की जगह की धूल फेफड़ों को नुकसान पहुँचा सकते हैं। धूम्रपान न करने वालों को भी सीओपीडी हो सकता है। डॉक्टर को इन जोखिमों और दिनचर्या में बदलाव बताएँ। स्पाइरोमेट्री साँस छोड़ने की मात्रा और गति मापती है। सिर्फ ऑक्सीजन का माप निदान नहीं करता।",
      ),
    ],
    [
      t("Daily care", "रोज़ की देखभाल"),
      t(
        "Use inhalers as prescribed and ask a clinician to check your technique. Ask about help to stop smoking, recommended vaccines and pulmonary rehabilitation, a supervised program of exercise and education. At check-in, record what you could do before needing a break and whether your cough or mucus changed.",
        "इनहेलर पर्चे के अनुसार लें और डॉक्टर से तरीका जाँचवाएँ। धूम्रपान छोड़ने में मदद, टीकों और विशेषज्ञ की देखरेख वाले फेफड़ों के व्यायाम कार्यक्रम के बारे में पूछें। रोज़ लिखें कि कितना काम करने पर आराम चाहिए और खाँसी या बलगम में क्या बदलाव आया।",
      ),
    ],
    [
      t("Flare-ups", "लक्षण बढ़ना"),
      t(
        "A flare-up is a worsening beyond your usual symptoms. Look for more breathlessness, cough or a change in mucus. Follow your written action plan and contact your care team promptly. Do not change medicines or oxygen flow on your own.",
        "सामान्य से अधिक साँस फूलना, खाँसी या बलगम में बदलाव लक्षण बढ़ने के संकेत हैं। लिखित कार्ययोजना का पालन करें और तुरंत डॉक्टर से संपर्क करें। दवाएँ या ऑक्सीजन का प्रवाह स्वयं न बदलें।",
      ),
    ],
  ];
  return (
    <>
      <article className="course">
        <h2>{t("Explore COPD", "सीओपीडी को समझें")}</h2>
        <div className="lessonTabs">
          {lessons.map(([name], i) => (
            <button
              key={i}
              aria-pressed={step === i}
              onClick={() => setStep(i)}
            >
              {i + 1}. {name}
            </button>
          ))}
        </div>
        <progress value={step + 1} max={4} aria-label={t("Lesson", "पाठ")} />
        <div aria-live="polite">
          <h3>{lessons[step][0]}</h3>
          <p>{lessons[step][1]}</p>
        </div>
        {step === 0 && (
          <div className="airways">
            {[false, true].map((narrow) => (
              <figure key={String(narrow)}>
                <svg viewBox="0 0 200 158" aria-hidden="true">
                  <circle
                    cx="100"
                    cy="79"
                    r="70"
                    fill="#f1a291"
                    stroke="#ad514c"
                    strokeWidth="3"
                  />
                  {Array.from({ length: 18 }, (_, i) => (
                    <ellipse
                      key={i}
                      cx="100"
                      cy="18"
                      rx="8"
                      ry="5"
                      transform={"rotate(" + i * 20 + " 100 79)"}
                      fill="#cc665c"
                    />
                  ))}
                  <circle cx="100" cy="79" r="52" fill="#df706c" />
                  <circle
                    cx="100"
                    cy="79"
                    r={narrow ? 29 : 47}
                    fill="#133b51"
                    stroke="#ffe0cd"
                    strokeWidth="5"
                  />
                  {narrow && (
                    <path
                      fill="#f9d87e"
                      d="M71 76Q85 54 93 72T114 67Q124 64 127 81C128 114 68 125 71 76"
                    />
                  )}
                </svg>
                <figcaption>
                  {narrow
                    ? t("Narrowed airway with mucus", "बलगम वाली सँकरी नली")
                    : t("Open airway", "खुली श्वास नली")}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        {step === 0 && (
          <small>
            {t(
              "Simplified cross-sections. Blue shows space for air. Yellow shows mucus.",
              "सरल चित्र में नीला हवा का रास्ता और पीला बलगम है।",
            )}
          </small>
        )}
        <div className="row">
          <button disabled={!step} onClick={() => setStep(step - 1)}>
            ← {t("Back", "पीछे")}
          </button>
          {step < 3 ? (
            <button className="primary" onClick={() => setStep(step + 1)}>
              {t("Next lesson", "अगला पाठ")} →
            </button>
          ) : (
            <a href="#practice">{t("Try the question", "सवाल हल करें")} ↓</a>
          )}
        </div>
        <a href="https://www.nhlbi.nih.gov/health/copd">NHLBI · COPD ↗</a>
      </article>
      <article>
        <h2>{t("Watch · What is COPD?", "देखें · सीओपीडी क्या है?")}</h2>
        <p>American Thoracic Society · {t("English audio", "अंग्रेज़ी में")}</p>
        {play ? (
          <iframe
            title="What is COPD? – American Thoracic Society"
            src="https://www.youtube-nocookie.com/embed/1pd1McD9GT8"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button className="videoCover" onClick={() => setPlay(true)}>
            ▶ {t("Load YouTube video", "YouTube वीडियो खोलें")}
          </button>
        )}
        <a
          href="https://www.youtube.com/watch?v=1pd1McD9GT8"
          target="_blank"
          rel="noreferrer"
        >
          {t("Watch on YouTube", "YouTube पर देखें")} ↗
        </a>
      </article>
      <article id="practice">
        <h2>{t("What would you do?", "आप क्या करेंगे?")}</h2>
        <p>
          {t(
            "Your usual walk feels harder and you are coughing more. Your oxygen reading looks unchanged.",
            "आज सामान्य सैर कठिन है और खाँसी बढ़ गई है। ऑक्सीजन का माप पहले जैसा है।",
          )}
        </p>
        {[
          t(
            "Wait for the oxygen reading to change",
            "ऑक्सीजन का माप बदलने का इंतज़ार करें",
          ),
          t(
            "Follow my action plan and contact my care team",
            "कार्ययोजना अपनाएँ और डॉक्टर से संपर्क करें",
          ),
        ].map((label, i) => (
          <button key={i} aria-pressed={choice === i} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
        <p role="status">
          {choice === 1
            ? t(
                "Correct. A change in symptoms matters even when oxygen looks unchanged.",
                "सही। ऑक्सीजन समान हो तब भी लक्षणों में बदलाव महत्वपूर्ण है।",
              )
            : choice === 0
              ? t(
                  "Try again. Waiting for a lower number could delay care.",
                  "फिर कोशिश करें। माप कम होने के इंतज़ार में देखभाल में देर हो सकती है।",
                )
              : ""}
        </p>
      </article>
      <div className="alert">
        {t(
          "If you are gasping or cannot speak because of breathlessness, seek emergency help now.",
          "यदि साँस की तकलीफ़ से बोल नहीं पा रहे हैं या हाँफ रहे हैं तो तुरंत आपात सहायता लें।",
        )}{" "}
        <a href="tel:112">{t("India · 112", "भारत · 112")}</a>
      </div>
    </>
  );
}
