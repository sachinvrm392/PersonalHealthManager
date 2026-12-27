import { fahrenheit } from "./model";
import { useState } from "react";

export type Forecast = {
  place: string;
  date: string;
  low: number;
  high: number;
  rain: number | null;
  latitude: number;
};

type Place = {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
};

export type Translate = (english: string, hindi: string) => string;

const placeLabel = (place: Place) =>
  [...new Set([place.name, place.admin1, place.country].filter(Boolean))].join(
    ", ",
  );

export function ForecastPicker({
  t,
  forecast,
  onChange,
  disabled,
}: {
  t: Translate;
  forecast: Forecast | null;
  onChange: (value: Forecast | null) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(Boolean(forecast));
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function search() {
    const city = query.trim();
    if (pending || city.length < 2) return;
    setPending(true);
    setPlaces([]);
    setMessage("");
    try {
      const params = new URLSearchParams({
        name: city,
        count: "6",
        language: "en",
      });
      const response = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?" + params,
        {
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) throw Error();
      const { results } = await response.json();
      const matches = results || [];
      setPlaces(matches);
      if (!matches.length)
        setMessage(
          t(
            "No cities found. Try another spelling.",
            "कोई शहर नहीं मिला। वर्तनी बदलकर देखें।",
          ),
        );
    } catch {
      setMessage(
        t(
          "City search unavailable. You can continue without weather.",
          "शहर की खोज उपलब्ध नहीं है। मौसम के बिना जारी रखें।",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  async function select(place: Place) {
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      const params = new URLSearchParams({
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        daily:
          "temperature_2m_min,temperature_2m_max,precipitation_probability_max",
        forecast_days: "2",
        timezone: "auto",
      });
      const response = await fetch(
        "https://api.open-meteo.com/v1/forecast?" + params,
        {
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) throw Error();
      const { daily } = await response.json();
      const [date, low, high, rain] = [
        daily?.time?.[0],
        daily?.temperature_2m_min?.[0],
        daily?.temperature_2m_max?.[0],
        daily?.precipitation_probability_max?.[0],
      ];
      if (
        typeof date !== "string" ||
        !Number.isFinite(low) ||
        !Number.isFinite(high)
      )
        throw Error();
      onChange({
        place: placeLabel(place),
        date,
        low,
        high,
        rain: Number.isFinite(rain) ? rain : null,
        latitude: place.latitude,
      });
      setPlaces([]);
    } catch {
      setMessage(
        t(
          "Weather unavailable. You can continue without it.",
          "मौसम उपलब्ध नहीं है। आप इसके बिना जारी रख सकते हैं।",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="weather-picker report-controls">
      <label>
        <input
          type="checkbox"
          checked={open}
          disabled={pending || disabled}
          onChange={(event) => {
            setOpen(event.target.checked);
            if (!event.target.checked) {
              onChange(null);
              setPlaces([]);
              setMessage("");
            }
          }}
        />
        {t(
          "Include local weather forecast (optional)",
          "स्थानीय मौसम पूर्वानुमान जोड़ें (वैकल्पिक)",
        )}
      </label>
      {open && (
        <>
          <label>
            {t("Search by city", "शहर खोजें")}
            <input
              type="search"
              value={query}
              maxLength={80}
              disabled={pending || disabled}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void search();
                }
              }}
              placeholder={t("Enter a city name", "शहर का नाम लिखें")}
            />
          </label>
          <button
            type="button"
            disabled={pending || disabled || query.trim().length < 2}
            onClick={search}
          >
            {t("Find cities", "शहर खोजें")}
          </button>
          {places.length > 0 && (
            <ul>
              {places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    disabled={pending || disabled}
                    onClick={() => select(place)}
                  >
                    {placeLabel(place)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {pending && (
            <p role="status">
              {t(
                "Loading weather information…",
                "मौसम की जानकारी लोड हो रही है…",
              )}
            </p>
          )}
          {message && <p role="status">{message}</p>}
        </>
      )}
    </section>
  );
}

export function ReportGuidance({
  t,
  forecast,
  worsening,
  urgent,
  canExercise,
}: {
  t: Translate;
  forecast: Forecast | null;
  worsening: boolean;
  urgent: boolean;
  canExercise: boolean;
}) {
  const winterMonths = forecast?.latitude < 0 ? [6, 7, 8] : [12, 1, 2];
  const cold =
    forecast &&
    (forecast.low <= 15 ||
      (Math.abs(forecast.latitude) >= 20 &&
        winterMonths.includes(Number(forecast.date.slice(5, 7)))));
  return (
    <>
      <section className="report-guidance">
        <h3>
          {t(
            "Important activities and follow-up",
            "ज़रूरी गतिविधियाँ और आगे की देखभाल",
          )}
        </h3>
        <ul>
          {urgent ? (
            <li className="warn">
              {t(
                "If urgent symptoms are happening now, seek emergency help immediately. Call 112 in India.",
                "अगर अभी गंभीर लक्षण हैं, तुरंत आपात सहायता लें। भारत में 112 पर कॉल करें।",
              )}
            </li>
          ) : worsening ? (
            <li>
              {t(
                "Your entries include worsening symptoms. Follow your written COPD action plan and contact your care team. Ask before increasing activity.",
                "आपकी जाँच में लक्षण बढ़े हैं। अपनी लिखित COPD योजना अपनाएँ और देखभाल टीम से संपर्क करें। गतिविधि बढ़ाने से पहले पूछें।",
              )}
            </li>
          ) : (
            canExercise && (
              <li>
                {t(
                  "If you feel at your usual baseline and have an activity plan from your clinician, follow it at your own pace and take breaks as needed.",
                  "अगर आप सामान्य जैसा महसूस कर रहे हैं और डॉक्टर ने गतिविधि योजना दी है, अपनी गति से उसका पालन करें और ज़रूरत पर आराम करें।",
                )}
              </li>
            )
          )}
          <li>
            {t(
              "Keep a note of breathing, cough, mucus and activity changes to discuss at your next appointment.",
              "अगली मुलाकात के लिए साँस, खाँसी, बलगम और गतिविधि में बदलाव लिखें।",
            )}
          </li>
          <li>
            {t(
              "Avoid smoke and use the medication and oxygen plan agreed with your clinician.",
              "धुएँ से बचें और डॉक्टर के साथ तय दवा और ऑक्सीजन योजना का पालन करें।",
            )}
          </li>
        </ul>
      </section>
      {forecast && (
        <section className="report-guidance">
          <h3>
            {t(
              "Local forecast and upcoming activities",
              "मौसम और गतिविधि की योजना",
            )}
          </h3>
          <p>
            {forecast.place} · {forecast.date} · {fahrenheit(forecast.low)}–
            {fahrenheit(forecast.high)} °F
            {forecast.rain !== null &&
              " · " +
                t("Chance of precipitation", "बारिश की संभावना") +
                " " +
                forecast.rain +
                "%"}
          </p>
          <small>
            {t("Forecast source", "पूर्वानुमान स्रोत")}{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
          </small>
          {!urgent && (
            <ul>
              {cold ? (
                <>
                  <li>
                    {t(
                      "Cold-weather preparation: dress in layers and cover your nose and mouth loosely with a scarf if cold air triggers symptoms.",
                      "ठंड के लिए तैयारी: परतों में कपड़े पहनें और ठंडी हवा से लक्षण बढ़ें तो नाक और मुँह पर ढीला मफलर रखें।",
                    )}
                  </li>
                  <li>
                    {t(
                      "Plan errands for a milder part of the day if you need to go out. Avoid strenuous outdoor exercise in severe cold.",
                      "अगर बाहर जाना हो तो दिन का कम ठंडा समय चुनें। कड़ाके की ठंड में बाहर ज़ोरदार व्यायाम से बचें।",
                    )}
                  </li>
                  {!worsening && canExercise && (
                    <li>
                      {t(
                        "If your clinician has approved exercise, ask about indoor walking or your pulmonary rehabilitation routine for cold days.",
                        "अगर डॉक्टर ने व्यायाम की अनुमति दी है, ठंड के दिनों के लिए घर के अंदर चलने या पल्मोनरी रिहैब के बारे में पूछें।",
                      )}
                    </li>
                  )}
                  <li>
                    {t(
                      "Check local air-quality alerts before going out. Ask your care team how to adapt your COPD plan on days when cold air makes breathing harder.",
                      "बाहर जाने से पहले स्थानीय वायु गुणवत्ता अलर्ट देखें। ठंडी हवा से साँस कठिन हो तो COPD योजना के बारे में देखभाल टीम से पूछें।",
                    )}
                  </li>
                </>
              ) : (
                <li>
                  {t(
                    "Check local alerts and plan around conditions that usually trigger your symptoms. If the weather aggravates your breathing, follow your action plan.",
                    "स्थानीय अलर्ट देखें और उन परिस्थितियों से बचने की योजना बनाएँ जिनसे लक्षण बढ़ते हैं। मौसम से साँस कठिन हो तो अपनी योजना अपनाएँ।",
                  )}
                </li>
              )}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

export function ReportNotice({ t }: { t: Translate }) {
  return (
    <div className="report-notice">
      <strong>
        {t(
          "Consult your doctor before following advice",
          "सलाह मानने से पहले डॉक्टर से परामर्श करें",
        )}
      </strong>
      <p>
        {t(
          "I am an AI assistant, not a professional doctor. Please consult your doctor before acting on any advice in this report.",
          "मैं एक AI सहायक हूँ, पेशेवर डॉक्टर नहीं। इस रिपोर्ट की किसी भी सलाह पर अमल करने से पहले अपने डॉक्टर से परामर्श करें।",
        )}
      </p>
    </div>
  );
}
