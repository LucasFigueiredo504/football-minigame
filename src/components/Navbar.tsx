import { useLocation, useNavigate } from "react-router-dom";
import { loadClub, formatMoney } from "../lib/store";

export function Navbar() {
  const navigate = useNavigate();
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
          { path: "/market", label: "Market" },
          { path: "/club", label: "Club" },
          { path: "/matches", label: "Matches" },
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
      <div className="flex flex-col items-end">
        <span className="text-[10px] text-gray-600 uppercase tracking-widest">
          Budget
        </span>
        <span className="text-lg font-black" style={{ color: "#1D9E75" }}>
          {formatMoney(club.budget)}
        </span>
      </div>
    </nav>
  );
}
