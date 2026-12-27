import { Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";

export function Brand() {
  return (
    <>
      <img src="/lungs.svg" width="44" height="44" alt="" />
      <span>
        BreatheWell <b>COPD</b>
      </span>
    </>
  );
}

export function ThemeSwitch({ hi }: { hi: boolean }) {
  const [dark, setDark] = useState(false);
  function apply(value: boolean) {
    document.documentElement.dataset.theme = value ? "dark" : "light";
    setDark(value);
  }
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("phm-theme");
      } catch {}
      apply(saved === "dark" || (saved !== "light" && system.matches));
    }
    const changed = (e: StorageEvent) => {
      if (!e.key || e.key === "phm-theme") sync();
    };
    sync();
    window.addEventListener("storage", changed);
    window.addEventListener("pageshow", sync);
    system.addEventListener("change", sync);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("pageshow", sync);
      system.removeEventListener("change", sync);
    };
  }, []);
  return (
    <span className="modePicker" role="group" aria-label={hi ? "थीम" : "Theme"}>
      {[false, true].map((value) => {
        const label = value ? (hi ? "डार्क" : "Dark") : hi ? "लाइट" : "Light";
        return (
          <button
            key={label}
            type="button"
            className="themeSwitch"
            title={label}
            aria-label={label}
            aria-pressed={dark === value}
            onClick={() => {
              apply(value);
              try {
                localStorage.setItem("phm-theme", value ? "dark" : "light");
              } catch {}
            }}
          >
            {value ? <Moon /> : <Sun />}
            <span>{label}</span>
          </button>
        );
      })}
    </span>
  );
}
