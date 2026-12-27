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
  function apply(next: boolean) {
    document.documentElement.dataset.theme = next ? "dark" : "light";
    setDark(next);
  }
  useEffect(() => {
    const preference = localStorage.getItem("phm-theme");
    apply(
      preference
        ? preference === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
  }, []);
  const label = dark
    ? hi
      ? "लाइट मोड"
      : "Light mode"
    : hi
      ? "डार्क मोड"
      : "Dark mode";
  return (
    <button
      type="button"
      className="themeSwitch"
      title={label}
      aria-label={label}
      onClick={() => {
        localStorage.setItem("phm-theme", dark ? "light" : "dark");
        apply(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
