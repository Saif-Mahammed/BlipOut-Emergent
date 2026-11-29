import { useEffect, useState } from "react";
import { Languages } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const LANGS = [["en", "English"], ["te", "తెలుగు"], ["hi", "हिन्दी"], ["ta", "தமிழ்"], ["kn", "ಕನ್ನಡ"], ["ur", "اردو"]];
const current = () => (document.cookie.match(/googtrans=\/en\/(\w+)/)?.[1]) || "en";

const setLang = (code) => {
  const host = window.location.hostname;
  const v = code === "en" ? "" : `/en/${code}`;
  const exp = code === "en" ? "; expires=Thu, 01 Jan 1970 00:00:00 GMT" : "";
  document.cookie = `googtrans=${v}; path=/${exp}`;
  document.cookie = `googtrans=${v}; path=/; domain=.${host}${exp}`;
  window.location.reload();
};

export const useTranslateWidget = () => {
  useEffect(() => {
    if (current() === "en" || window.__gtLoaded) return;
    window.__gtLoaded = true;
    window.googleTranslateElementInit = () => new window.google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "gt-el");
    const s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.body.appendChild(s);
  }, []);
};

export default function LangSwitch({ dark = false }) {
  const [lang] = useState(current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-testid="lang-switch" aria-label="Change language"
        className={`notranslate inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors ${dark ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"}`}>
        <Languages className="h-4 w-4" /><span className="hidden uppercase sm:inline">{lang}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="notranslate w-40 rounded-xl">
        {LANGS.map(([c, l]) => (
          <DropdownMenuItem key={c} data-testid={`lang-${c}`} onClick={() => setLang(c)} className={lang === c ? "font-semibold" : ""}>{l}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
