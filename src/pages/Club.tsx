import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  loadClub,
  saveClub,
  formatMoney,
  overallRating,
  calcPrice,
  ROLE_COLOR,
  ROLE_LABEL,
  FORMATIONS,
  FORMATION_POSITIONS,
  COLOR_PRESETS,
  DEFAULT_COLORS,
  isPlayerUnavailable,
  unavailableReason,
  MINIMUM_SQUAD_SIZE,
} from "../lib/store";
import type {
  ClubState,
  ClubPlayer,
  Role,
  FormationKey,
  TeamColors,
} from "../lib/store";
import { Navbar } from "../components/Navbar";
import { useI18n } from "../lib/i18n";
const FORMATION_KEYS: FormationKey[] = [
  "4-3-3",
  "4-4-2",
  "4-2-3-1",
  "3-5-2",
  "5-3-2",
];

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
      <span className="w-6 text-gray-500 font-bold uppercase">{label}</span>
      <div
        className="flex-1 h-1 rounded-full"
        style={{ background: "#1a1a1a" }}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
      <span className="w-5 text-right font-black text-xs" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

// ─── Player Status Badge ──────────────────────────────────────────────────────
function StatusBadge({ player }: { player: ClubPlayer }) {
  const s = player.status;
  if (!s) return null;

  if (s.injured && (s.injuryGamesLeft ?? 0) > 0) {
    return (
      <span
        className="flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
        style={{ background: "#1e3a5f", color: "#60a5fa" }}
      >
        🚑 {s.injuryGamesLeft}g
      </span>
    );
  }
  if (s.suspended && (s.suspensionGamesLeft ?? 0) > 0) {
    return (
      <span
        className="flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
        style={{ background: "#2a0f0f", color: "#f87171" }}
      >
        🟥 {s.suspensionGamesLeft}g
      </span>
    );
  }
  if ((s.yellowCards ?? 0) > 0) {
    return (
      <span
        className="flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
        style={{ background: "#2a1f00", color: "#fbbf24" }}
      >
        {"🟨".repeat(s.yellowCards ?? 0)}
      </span>
    );
  }
  return null;
}

// ─── Formation Selector Modal ─────────────────────────────────────────────────
function FormationModal({
  current,
  onSelect,
  onClose,
}: {
  current: FormationKey;
  onSelect: (f: FormationKey) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl p-6 w-80"
        style={{ background: "#111", border: "1px solid #222" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-black uppercase tracking-widest text-white mb-4">
          {t("formation")}
        </h2>
        <div className="flex flex-col gap-2">
          {FORMATION_KEYS.map((f) => {
            const slots = FORMATIONS[f];
            const defs = slots.filter((s) => s.role === "DEF").length;
            const mids = slots.filter((s) => s.role === "MID").length;
            const atts = slots.filter((s) => s.role === "ATT").length;
            const isCurrent = f === current;
            return (
              <button
                key={f}
                onClick={() => {
                  onSelect(f);
                  onClose();
                }}
                className="flex items-center justify-between px-4 py-3 rounded-xl transition-all"
                style={{
                  background: isCurrent ? "#1D9E75" : "#1a1a1a",
                  border: `1px solid ${isCurrent ? "#1D9E75" : "#2a2a2a"}`,
                  color: isCurrent ? "white" : "#aaa",
                }}
              >
                <span className="font-black text-base tracking-wider">{f}</span>
                <span className="text-xs font-bold opacity-60">
                  {defs} DEF · {mids} MID · {atts} ATT
                </span>
              </button>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="mt-4 w-full py-2 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500"
          style={{ background: "#1a1a1a" }}
        >
          {t("cancel")}
        </button>
      </div>
    </div>
  );
}

// ─── Color Picker Modal ───────────────────────────────────────────────────────
function ColorModal({
  colors,
  onChange,
  onClose,
}: {
  colors: TeamColors;
  onChange: (c: TeamColors) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [local, setLocal] = useState<TeamColors>(colors);
  const apply = () => {
    onChange(local);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl p-6 w-80"
        style={{ background: "#111", border: "1px solid #222" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-black uppercase tracking-widest text-white mb-4">
          {t("teamColors")}
        </h2>
        <div className="flex items-center justify-center gap-4 mb-5">
          <div
            className="w-16 h-20 rounded-xl flex items-center justify-center text-3xl font-black shadow-lg transition-all duration-200"
            style={{
              background: local.primary,
              color: local.secondary,
              border: `3px solid ${local.secondary}`,
            }}
          >
            ⚽
          </div>
          <div className="text-xs text-gray-500 font-bold uppercase tracking-widest text-center">
            {t("kitPreview").split(" ")[0]}
            <br />
            {t("kitPreview").split(" ").slice(1).join(" ") || ""}
          </div>
        </div>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">
          {t("presets")}
        </p>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.name}
              title={preset.name}
              onClick={() =>
                setLocal({
                  primary: preset.primary,
                  secondary: preset.secondary,
                })
              }
              className="rounded-lg h-8 transition-all hover:scale-110 active:scale-95"
              style={{
                background: preset.primary,
                border: `2px solid ${preset.secondary}`,
                outline:
                  local.primary === preset.primary ? `2px solid white` : "none",
                outlineOffset: "2px",
              }}
            />
          ))}
        </div>
        <div className="flex flex-col gap-3 mb-5">
          <div className="flex items-center gap-3">
            <label className="text-xs font-black uppercase tracking-widest text-gray-400 w-20">
              {t("primary")}
            </label>
            <input
              type="color"
              value={local.primary}
              onChange={(e) =>
                setLocal((c) => ({ ...c, primary: e.target.value }))
              }
              className="h-8 w-14 rounded cursor-pointer border-0 bg-transparent"
            />
            <span className="text-xs text-gray-600 font-mono">
              {local.primary}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-black uppercase tracking-widest text-gray-400 w-20">
              {t("secondary")}
            </label>
            <input
              type="color"
              value={local.secondary}
              onChange={(e) =>
                setLocal((c) => ({ ...c, secondary: e.target.value }))
              }
              className="h-8 w-14 rounded cursor-pointer border-0 bg-transparent"
            />
            <span className="text-xs text-gray-600 font-mono">
              {local.secondary}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={apply}
            className="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white"
            style={{ background: "#1D9E75" }}
          >
            {t("apply")}
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500"
            style={{ background: "#1a1a1a" }}
          >
            {t("cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Pitch Formation View ─────────────────────────────────────────────────────
function PitchView({
  players,
  selected,
  onSelectSlot,
  formation,
  teamColors,
}: {
  players: (ClubPlayer | null)[];
  selected: number | null;
  onSelectSlot: (i: number) => void;
  formation: FormationKey;
  teamColors: TeamColors;
}) {
  const slots = FORMATIONS[formation];
  const positions = FORMATION_POSITIONS[formation];

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #1a5c28 0%, #1e6b2e 50%, #1a5c28 100%)",
        paddingTop: "62%",
        border: "2px solid #1a3a1e",
      }}
    >
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 62"
        preserveAspectRatio="none"
      >
        <rect
          x="2"
          y="2"
          width="96"
          height="58"
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.5"
        />
        <line
          x1="50"
          y1="2"
          x2="50"
          y2="60"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.5"
        />
        <circle
          cx="50"
          cy="31"
          r="10"
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.5"
        />
        <rect
          x="2"
          y="17"
          width="12"
          height="28"
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.5"
        />
        <rect
          x="86"
          y="17"
          width="12"
          height="28"
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="0.5"
        />
      </svg>

      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute inset-y-0"
          style={{
            left: `${i * 12.5}%`,
            width: "12.5%",
            background: i % 2 === 0 ? "rgba(0,0,0,0.04)" : "transparent",
          }}
        />
      ))}

      {positions.map((pos, i) => {
        const p = players[i];
        const slot = slots[i];
        const isSelected = selected === i;
        const roleCol = ROLE_COLOR[slot.role];
        const ovr = p ? overallRating(p.skills) : null;
        const ovrColor = ovr
          ? ovr >= 85
            ? "#f59e0b"
            : ovr >= 75
              ? "#10b981"
              : "#6b7280"
          : "#333";
        const unavail = p ? isPlayerUnavailable(p) : false;

        return (
          <div
            key={i}
            className="absolute flex flex-col items-center gap-0.5 cursor-pointer"
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: "translate(-50%, -50%)",
            }}
            onClick={() => onSelectSlot(i)}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-black transition-all duration-150 relative"
              style={{
                background: unavail
                  ? "#2a0a0a"
                  : p
                    ? teamColors.primary
                    : "#111",
                border: isSelected
                  ? "2px solid white"
                  : unavail
                    ? "2px solid #ef4444"
                    : p
                      ? `2px solid ${ovrColor}`
                      : `2px dashed #333`,
                boxShadow: isSelected
                  ? "0 0 0 3px rgba(255,255,255,0.3)"
                  : unavail
                    ? "0 0 0 2px rgba(239,68,68,0.3)"
                    : "none",
                color: unavail ? "#ef4444" : p ? teamColors.secondary : "#444",
              }}
            >
              {unavail
                ? p?.status?.injured
                  ? "🚑"
                  : "🟥"
                : p
                  ? (ovr ?? "?")
                  : "+"}
            </div>
            <span
              className="text-[9px] font-black uppercase px-1 rounded"
              style={{
                background: isSelected ? "white" : `${roleCol}33`,
                color: isSelected ? "#111" : roleCol,
              }}
            >
              {slot.label}
            </span>
            {p && (
              <span
                className="text-[8px] text-white font-bold leading-none max-w-12 text-center truncate"
                style={{ color: unavail ? "#ef4444" : "white" }}
              >
                {p.name.split(" ")[1] ?? p.name}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Player Row (bench) ───────────────────────────────────────────────────────
function BenchRow({
  player,
  isSelected,
  onSelect,
  onSell,
  slotLabel,
}: {
  player: ClubPlayer;
  isSelected: boolean;
  onSelect: () => void;
  onSell: () => void;
  slotLabel: string | null;
}) {
  const { t } = useI18n();
  const ovr = overallRating(player.skills);
  const roleCol = ROLE_COLOR[player.role];
  const sellPrice = Math.round(calcPrice(player.skills, player.role) * 0.7);
  const unavail = isPlayerUnavailable(player);
  const reason = unavailableReason(player);
  const yellowCount = player.status?.yellowCards ?? 0;

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all duration-150"
      style={{
        background: isSelected
          ? "#1a1a1a"
          : unavail
            ? "#150a0a"
            : "transparent",
        border: `1px solid ${isSelected ? "#333" : unavail ? "#2a1010" : "transparent"}`,
      }}
      onClick={onSelect}
    >
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0"
        style={{
          background: unavail ? "#1a0a0a" : "#111",
          border: `2px solid ${unavail ? "#ef4444" : ovr >= 85 ? "#f59e0b" : ovr >= 75 ? "#10b981" : "#3b82f6"}`,
          color: unavail
            ? "#ef4444"
            : ovr >= 85
              ? "#f59e0b"
              : ovr >= 75
                ? "#10b981"
                : "#3b82f6",
        }}
      >
        {unavail ? (player.status?.injured ? "🚑" : "🟥") : ovr}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`font-black text-sm truncate ${unavail ? "text-red-400" : "text-white"}`}
          >
            {player.name}
          </span>
          <span
            className="text-[9px] font-black px-1.5 py-0.5 rounded uppercase flex-shrink-0"
            style={{ background: `${roleCol}22`, color: roleCol }}
          >
            {ROLE_LABEL[player.role]}
          </span>
          {slotLabel && !unavail && (
            <span className="text-[9px] font-bold text-green-500 flex-shrink-0">
              {slotLabel}
            </span>
          )}
          {slotLabel && unavail && (
            <span className="text-[9px] font-bold text-red-400 flex-shrink-0">
              ⚠ {slotLabel}
            </span>
          )}
          <StatusBadge player={player} />
        </div>
        <div
          className="text-[10px] mt-0.5"
          style={{ color: unavail ? "#ef444488" : "#666" }}
        >
          {player.nationality} · {player.age}y
          {reason && (
            <span
              className="ml-2 font-bold"
              style={{ color: player.status?.injured ? "#60a5fa" : "#f87171" }}
            >
              — {reason}
            </span>
          )}
        </div>
        {/* Yellow card warning */}
        {!unavail && yellowCount === 1 && (
          <div className="text-[9px] font-black text-yellow-400 mt-0.5">
            🟨 {t("oneMoreYellow")}
          </div>
        )}
      </div>

      <div className="hidden sm:flex flex-col gap-0.5 w-24">
        <SkillBar label="ATK" value={player.skills.atk} color="#ef4444" />
        <SkillBar label="MID" value={player.skills.mid} color="#10b981" />
        <SkillBar label="DEF" value={player.skills.def} color="#3b82f6" />
      </div>

      <button
        className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
        style={{
          background: "#1a1a1a",
          color: "#D85A30",
          border: "1px solid #2a1a1a",
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSell();
        }}
      >
        Sell
        <br />
        {formatMoney(sellPrice)}
      </button>
    </div>
  );
}

// ─── Club Page ────────────────────────────────────────────────────────────────
export default function ClubPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [club, setClub] = useState<ClubState>(loadClub());
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(club.name);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showFormation, setShowFormation] = useState(false);
  const [showColors, setShowColors] = useState(false);

  useEffect(() => {
    saveClub(club);
  }, [club]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const formation = club.formation ?? "4-3-3";
  const slots = FORMATIONS[formation];
  const colors = club.colors ?? DEFAULT_COLORS;

  const pitchPlayers: (ClubPlayer | null)[] = slots.map(
    (_, i) => club.players.find((p) => p.position === i) ?? null,
  );

  const handleSaveName = () => {
    if (nameInput.trim()) setClub((c) => ({ ...c, name: nameInput.trim() }));
    setEditingName(false);
  };

  const handleChangeFormation = (f: FormationKey) => {
    setClub((c) => ({
      ...c,
      formation: f,
      players: c.players.map((p) => ({ ...p, position: null })),
    }));
    setSelectedSlot(null);
    setSelectedPlayer(null);
    showToast(`Formation changed to ${f} — re-assign players`);
  };

  const handleChangeColors = (c: TeamColors) => {
    setClub((prev) => ({ ...prev, colors: c }));
  };

  const handleSlotClick = (slotIdx: number) => {
    const slot = slots[slotIdx];
    if (selectedPlayer) {
      const player = club.players.find((p) => p.id === selectedPlayer);
      if (!player) return;
      if (slot.role === "GK" && player.role !== "GK") {
        showToast("Only GKs can play here!");
        return;
      }
      if (player.role === "GK" && slot.role !== "GK") {
        showToast("GKs can only play in goal!");
        return;
      }
      setClub((c) => ({
        ...c,
        players: c.players.map((p) => {
          if (p.id === selectedPlayer) return { ...p, position: slotIdx };
          if (p.position === slotIdx) return { ...p, position: null };
          return p;
        }),
      }));
      setSelectedPlayer(null);
      setSelectedSlot(null);
      return;
    }
    setSelectedSlot(slotIdx === selectedSlot ? null : slotIdx);
    const occupant = pitchPlayers[slotIdx];
    if (occupant) setSelectedPlayer(occupant.id);
    else setSelectedPlayer(null);
  };

  const handleBenchClick = (playerId: string) => {
    if (selectedSlot !== null) {
      const slot = slots[selectedSlot];
      const player = club.players.find((p) => p.id === playerId)!;
      if (slot.role === "GK" && player.role !== "GK") {
        showToast("Only GKs can play here!");
        return;
      }
      if (player.role === "GK" && slot.role !== "GK") {
        showToast("GKs can only play in goal!");
        return;
      }
      if (isPlayerUnavailable(player)) {
        showToast(
          `${player.name} is ${unavailableReason(player)} and cannot start!`,
        );
        return;
      }
      setClub((c) => ({
        ...c,
        players: c.players.map((p) => {
          if (p.id === playerId) return { ...p, position: selectedSlot };
          if (p.position === selectedSlot) return { ...p, position: null };
          return p;
        }),
      }));
      setSelectedSlot(null);
      setSelectedPlayer(null);
    } else {
      setSelectedPlayer(playerId === selectedPlayer ? null : playerId);
    }
  };

  const handleRemoveFromSlot = (playerId: string) => {
    setClub((c) => ({
      ...c,
      players: c.players.map((p) =>
        p.id === playerId ? { ...p, position: null } : p,
      ),
    }));
    setSelectedPlayer(null);
    setSelectedSlot(null);
  };

  const handleSell = (player: ClubPlayer) => {
    if (club.players.length <= MINIMUM_SQUAD_SIZE) {
      showToast(`${t("keepPlayers")} ${MINIMUM_SQUAD_SIZE} ${t("players")}`);
      return;
    }
    const sellPrice = Math.round(calcPrice(player.skills, player.role) * 0.7);
    setClub((c) => ({
      ...c,
      budget: c.budget + sellPrice,
      players: c.players.filter((p) => p.id !== player.id),
    }));
    showToast(`${player.name} sold for ${formatMoney(sellPrice)}`);
    setSelectedPlayer(null);
  };

  const avgOvr =
    club.players.length > 0
      ? Math.round(
          club.players.reduce((s, p) => s + overallRating(p.skills), 0) /
            club.players.length,
        )
      : 0;

  const positionedCount = club.players.filter(
    (p) => p.position !== null,
  ).length;
  const unavailableInXI = pitchPlayers.filter(
    (p) => p && isPlayerUnavailable(p),
  ).length;

  return (
    <div
      className="min-h-screen"
      style={{
        background: "#0a0a0a",
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
      }}
    >
      {showFormation && (
        <FormationModal
          current={formation}
          onSelect={handleChangeFormation}
          onClose={() => setShowFormation(false)}
        />
      )}
      {showColors && (
        <ColorModal
          colors={colors}
          onChange={handleChangeColors}
          onClose={() => setShowColors(false)}
        />
      )}

      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-40 px-6 py-3 rounded-xl text-sm font-black uppercase tracking-widest text-white shadow-2xl"
          style={{ background: "#1D9E75" }}
        >
          {toast}
        </div>
      )}
      <Navbar />

      <div className="px-8 pt-8 pb-16 max-w-7xl mx-auto">
        {/* Club Header */}
        <div className="flex items-end justify-between gap-6 mb-8 flex-wrap">
          <div>
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                  onBlur={handleSaveName}
                  className="text-5xl font-black bg-transparent text-white border-b-2 outline-none w-72"
                  style={{ borderColor: "#1D9E75" }}
                />
              </div>
            ) : (
              <h1
                className="text-5xl font-black uppercase tracking-tight text-white cursor-pointer hover:text-green-400 transition-colors"
                onClick={() => {
                  setEditingName(true);
                  setNameInput(club.name);
                }}
                title={t("rename")}
              >
                {club.name} <span className="text-2xl text-gray-600">✎</span>
              </h1>
            )}
            <p className="text-gray-500 text-sm mt-1 uppercase tracking-widest">
              {club.players.length} {t("players")} · {positionedCount}/11 {t("positioned")} ·
              {t("avgOvr")} {avgOvr || "—"}
              {unavailableInXI > 0 && (
                <span className="ml-2 font-black text-red-400">
                  · ⚠ {unavailableInXI} {t("unavailable")}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowColors(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              style={{
                background: "#1a1a1a",
                border: "1px solid #2a2a2a",
                color: "#ccc",
              }}
            >
              <span className="flex gap-1.5 items-center">
                <span
                  className="w-4 h-4 rounded-full inline-block"
                  style={{
                    background: colors.primary,
                    border: `2px solid ${colors.secondary}`,
                  }}
                />
              </span>
              {t("colors")}
            </button>
            <button
              onClick={() => setShowFormation(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              style={{
                background: "#1a1a1a",
                border: "1px solid #2a2a2a",
                color: "#ccc",
              }}
            >
              ⚙ {formation}
            </button>
          </div>
        </div>

        {/* Unavailable players alert */}
        {unavailableInXI > 0 && (
          <div
            className="mb-6 flex items-start gap-3 px-4 py-3 rounded-xl"
            style={{ background: "#2a0f0f", border: "1px solid #ef444433" }}
          >
            <span className="text-xl flex-shrink-0">⚠️</span>
            <div>
              <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-1">
                {t("lineupIssue")}
              </p>
              <p className="text-xs text-red-300">
                {unavailableInXI} player{unavailableInXI > 1 ? "s are" : " is"}{" "}
                {t("squadLineupHint")}. {t("removeBeforeFixtures")}.
              </p>
            </div>
          </div>
        )}

        {club.players.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="text-6xl mb-4">🏟️</div>
            <p className="text-2xl font-black text-white uppercase tracking-widest mb-2">
              {t("squadEmpty")}
            </p>
            <p className="text-gray-500 text-sm mb-6">
              {t("goToMarket")}
            </p>
            <button
              onClick={() => navigate("/market")}
              className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-white"
              style={{ background: "#1D9E75" }}
            >
              {t("goToMarket")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Pitch */}
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3">
                {t("formation")} ({formation}) ·{" "}
                {selectedSlot !== null
                  ? `${t("formationHint")} ${slots[selectedSlot].label}`
                  : t("clickSlotPlayer")}
              </p>
              <PitchView
                players={pitchPlayers}
                selected={selectedSlot}
                onSelectSlot={handleSlotClick}
                formation={formation}
                teamColors={colors}
              />
              {selectedPlayer &&
                pitchPlayers.some((p) => p?.id === selectedPlayer) && (
                  <button
                    className="mt-3 w-full py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all hover:scale-105"
                    style={{
                      background: "#1a1a1a",
                      color: "#D85A30",
                      border: "1px solid #2a1a1a",
                    }}
                    onClick={() => {
                      const p = club.players.find(
                        (x) => x.id === selectedPlayer,
                      );
                      if (p) handleRemoveFromSlot(p.id);
                    }}
                  >
                    {t("removeFromFormation")}
                  </button>
                )}
            </div>

            {/* Right: Squad list */}
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3">
                {t("squad")} ·{" "}
                {selectedSlot !== null
                  ? t("pickPlayer")
                  : t("squadHint")}
              </p>
              <div className="flex flex-col gap-1">
                {(["GK", "DEF", "MID", "ATT"] as Role[]).map((role) => {
                  const group = club.players.filter((p) => p.role === role);
                  if (group.length === 0) return null;
                  return (
                    <div key={role}>
                      <p
                        className="text-[10px] font-black uppercase tracking-widest px-4 py-1.5 mb-0.5"
                        style={{ color: ROLE_COLOR[role] }}
                      >
                        {ROLE_LABEL[role]}
                      </p>
                      {group.map((p) => {
                        const slotLabel =
                          p.position !== null
                            ? (slots[p.position]?.label ?? null)
                            : null;
                        return (
                          <BenchRow
                            key={p.id}
                            player={p}
                            isSelected={selectedPlayer === p.id}
                            onSelect={() => handleBenchClick(p.id)}
                            onSell={() => handleSell(p)}
                            slotLabel={slotLabel}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
