import { useLocation, useNavigate } from "react-router-dom";
import { loadClub, formatMoney } from "../lib/store";
import { useI18n, type Language } from "../lib/i18n";

export function Navbar() {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useI18n();
  const { pathname } = useLocation();
  const club = loadClub();
  return (
    <nav
      className="flex items-center justify-between px-8 py-4 border-b"
      style={{ borderColor: "#1a1a1a" }}
    >
      <span className="text-2xl font-black tracking-tight text-white">
        ⚽ SoccerSim
      </span>
      <div className="flex gap-1">
        {[
          { path: "/market", label: t("market") },
          { path: "/club", label: t("club") },
          { path: "/matches", label: t("matches") },
        ].map((p) => (
          <button
            key={p.path}
            onClick={() => navigate(p.path)}
            className="px-5 py-2 rounded-lg text-sm font-black uppercase tracking-widest transition-all"
            style={{
              background: (
                p.path === "/" ? pathname === "/" : pathname.startsWith(p.path)
              )
                ? "#1D9E75"
                : "transparent",
              color: (
                p.path === "/" ? pathname === "/" : pathname.startsWith(p.path)
              )
                ? "white"
                : "#666",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
          {t("language")}
          <select
            aria-label={t("language")}
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
            className="rounded-lg border px-2 py-1.5 text-xs font-bold text-white outline-none"
            style={{ background: "#161616", borderColor: "#333" }}
          >
            <option value="en">English</option>
            <option value="pt">Português</option>
            <option value="es">Español</option>
          </select>
        </label>
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-gray-600 uppercase tracking-widest">
            {t("budget")}
          </span>
          <span className="text-lg font-black" style={{ color: "#1D9E75" }}>
            {formatMoney(club.budget)}
          </span>
        </div>
      </div>
    </nav>
  );
}
