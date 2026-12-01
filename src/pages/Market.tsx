import { useState, useEffect } from "react";
import {
  loadClub,
  saveClub,
  loadMarket,
  refreshMarket,
  formatMoney,
  overallRating,
  ROLE_COLOR,
  ROLE_LABEL,
} from "../lib/store";
import type { MarketPlayer, ClubState, Role } from "../lib/store";
import { Navbar } from "../components/Navbar";
import { useI18n } from "../lib/i18n";

// ─── Skill Bar ────────────────────────────────────────────────────────────────
function SkillBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-6 text-gray-400 font-bold uppercase">{label}</span>
      <div
        className="flex-1 h-1.5 rounded-full"
        style={{ background: "#1a1a1a" }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
      <span className="w-5 text-right font-black" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

// ─── Player Card ─────────────────────────────────────────────────────────────
function PlayerCard({
  player,
  owned,
  canAfford,
  onBuy,
}: {
  player: MarketPlayer;
  owned: boolean;
  canAfford: boolean;
  onBuy: () => void;
}) {
  const { t } = useI18n();
  const ovr = overallRating(player.skills);
  const roleCol = ROLE_COLOR[player.role];
  const ovrColor =
    ovr >= 85
      ? "#f59e0b"
      : ovr >= 75
        ? "#10b981"
        : ovr >= 65
          ? "#3b82f6"
          : "#6b7280";

  return (
    <div
      className="relative flex flex-col rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-1"
      style={{
        background: "linear-gradient(160deg, #161616 0%, #111 100%)",
        border: `1px solid ${owned ? "#2a2a2a" : "#222"}`,
        boxShadow: owned ? "none" : "0 4px 24px rgba(0,0,0,0.4)",
        opacity: owned ? 0.5 : 1,
      }}
    >
      {/* Top stripe */}
      <div className="h-1 w-full" style={{ background: roleCol }} />

      <div className="p-4 flex flex-col gap-3">
        {/* Header row */}
        <div className="flex items-start justify-between">
          <div>
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest"
              style={{ background: `${roleCol}22`, color: roleCol }}
            >
              {ROLE_LABEL[player.role]}
            </span>
            <p className="text-sm font-black text-white mt-1 leading-tight">
              {player.name}
            </p>
            <p className="text-[10px] text-gray-500 mt-0.5">
              {player.nationality} · {player.age}y
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black" style={{ color: ovrColor }}>
              {ovr}
            </p>
            <p className="text-[9px] text-gray-600 uppercase tracking-widest">
              OVR
            </p>
          </div>
        </div>

        {/* Skills */}
        <div className="flex flex-col gap-1.5">
          <SkillBar label="ATK" value={player.skills.atk} color="#ef4444" />
          <SkillBar label="MID" value={player.skills.mid} color="#10b981" />
          <SkillBar label="DEF" value={player.skills.def} color="#3b82f6" />
        </div>

        {/* Price + Buy */}
        <div className="flex items-center justify-between mt-1">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">
              {t("price")}
            </p>
            <p className="text-base font-black text-white">
              {formatMoney(player.price)}
            </p>
          </div>
          {owned ? (
            <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">
              {t("owned")}
            </span>
          ) : (
            <button
              onClick={onBuy}
              disabled={!canAfford}
              className="px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: canAfford ? "#1D9E75" : "#333",
                color: "white",
              }}
            >
              {t("buy")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Market Page ──────────────────────────────────────────────────────────────
type FilterRole = "ALL" | Role;

export default function MarketPage() {
  const { t } = useI18n();
  const [market, setMarket] = useState<MarketPlayer[]>([]);
  const [club, setClub] = useState<ClubState>(loadClub());
  const [filter, setFilter] = useState<FilterRole>("ALL");
  const [sort, setSort] = useState<"ovr" | "price" | "age">("ovr");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setMarket(loadMarket());
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleBuy = (player: MarketPlayer) => {
    if (club.budget < player.price) return showToast(t("notEnoughBudget"));
    const updated: ClubState = {
      ...club,
      budget: club.budget - player.price,
      players: [...club.players, { ...player, position: null }],
    };
    setClub(updated);
    saveClub(updated);
    showToast(`${player.name} ${t("signed")} ${formatMoney(player.price)}`);
  };

  const handleRefresh = () => {
    setMarket(refreshMarket());
    showToast(t("marketRefilled"));
  };

  const ownedIds = new Set(club.players.map((p) => p.id));

  const filtered = market
    .filter((p) => filter === "ALL" || p.role === filter)
    .sort((a, b) => {
      if (sort === "ovr")
        return overallRating(b.skills) - overallRating(a.skills);
      if (sort === "price") return b.price - a.price;
      return a.age - b.age;
    });

  const filterBtns: FilterRole[] = ["ALL", "GK", "DEF", "MID", "ATT"];

  return (
    <div
      className="min-h-screen"
      style={{
        background: "#0a0a0a",
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
      }}
    >
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl text-sm font-black uppercase tracking-widest text-white shadow-2xl"
          style={{ background: "#1D9E75", animation: "fadeIn 0.2s" }}
        >
          {toast}
        </div>
      )}

      {/* Nav */}
      <Navbar />

      {/* Header */}
      <div className="px-8 pt-8 pb-4">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-5xl font-black uppercase tracking-tight text-white">
              {t("transferMarket").split(" ")[0]}
              <br />
              {t("transferMarket").split(" ").slice(1).join(" ") || t("market")}
            </h1>
            <p className="text-gray-500 text-sm mt-1 uppercase tracking-widest">
              {market.length} {t("playersAvailable")}
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
            style={{
              background: "#161616",
              color: "#666",
              border: "1px solid #222",
            }}
          >
            ↺ {t("refresh")}
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mt-6 flex-wrap">
          <div
            className="flex gap-1 p-1 rounded-xl"
            style={{ background: "#111" }}
          >
            {filterBtns.map((r) => (
              <button
                key={r}
                onClick={() => setFilter(r)}
                className="px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all"
                style={{
                  background:
                    filter === r
                      ? r === "ALL"
                        ? "#333"
                        : ROLE_COLOR[r as Role]
                      : "transparent",
                  color: filter === r ? "white" : "#555",
                }}
              >
                {r === "ALL" ? t("all") : r}
              </button>
            ))}
          </div>
          <div
            className="flex gap-1 p-1 rounded-xl ml-auto"
            style={{ background: "#111" }}
          >
            {(["ovr", "price", "age"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSort(s)}
                className="px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all"
                style={{
                  background: sort === s ? "#222" : "transparent",
                  color: sort === s ? "white" : "#555",
                }}
              >
                {s === "ovr" ? t("ovr") : s === "age" ? t("age") : t("price")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="px-8 pb-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {filtered.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              owned={ownedIds.has(p.id)}
              canAfford={club.budget >= p.price}
              onBuy={() => handleBuy(p)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
