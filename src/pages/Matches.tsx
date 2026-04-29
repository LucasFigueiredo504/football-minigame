import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  loadClub,
  loadSeason,
  saveSeason,
  startNewSeason,
  formatMoney,
  loadResults,
  COMPETITION_CONFIG,
  updateStandingsAfterMatch,
  squadReadinessError,
  isPlayerUnavailable,
  unavailableReason,
  FORMATIONS,
} from "../lib/store";
import type {
  MatchResult,
  SeasonFixture,
  SeasonState,
  StandingRow,
  CompetitionId,
  ClubPlayer,
} from "../lib/store";
import { Navbar } from "../components/Navbar";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function computeClubAvgSkills(players: ClubPlayer[]) {
  if (players.length === 0) return { atk: 65, def: 65, mid: 65 };
  const positioned = players.filter((p) => p.position !== null);
  const pool = positioned.length >= 8 ? positioned : players;
  const n = pool.length;
  return {
    atk: Math.round(pool.reduce((s, p) => s + p.skills.atk, 0) / n),
    def: Math.round(pool.reduce((s, p) => s + p.skills.def, 0) / n),
    mid: Math.round(pool.reduce((s, p) => s + p.skills.mid, 0) / n),
  };
}

const DIFF_STYLE: Record<string, { bg: string; color: string }> = {
  Easy: { bg: "#0f2a1a", color: "#34d399" },
  Medium: { bg: "#1a1a0a", color: "#fbbf24" },
  Hard: { bg: "#2a0f0f", color: "#f87171" },
  Elite: { bg: "#1a0a2a", color: "#a78bfa" },
};

// ─── Recent Result Badge ──────────────────────────────────────────────────────

function ResultBadge({ result }: { result: MatchResult }) {
  const isHome = result.playerTeam === "home";
  const myScore = isHome ? result.homeScore : result.awayScore;
  const oppScore = isHome ? result.awayScore : result.homeScore;
  const oppName = isHome ? result.awayTeam : result.homeTeam;

  const outcomeStyle = {
    win: { bg: "#0f2a1a", color: "#34d399", label: "W" },
    loss: { bg: "#2a0f0f", color: "#f87171", label: "L" },
    draw: { bg: "#1a1a0a", color: "#fbbf24", label: "D" },
  }[result.outcome];

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl"
      style={{ background: "#0d0d0d", border: "1px solid #161616" }}
    >
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0"
        style={{ background: outcomeStyle.bg, color: outcomeStyle.color }}
      >
        {outcomeStyle.label}
      </span>
      <div className="flex-1 min-w-0">
        <span className="text-xs font-black text-white truncate block">
          vs {oppName}
        </span>
        <span className="text-[9px] text-gray-600 uppercase tracking-widest">
          {result.competition}
        </span>
      </div>
      <span className="text-sm font-black text-white tabular-nums">
        {myScore}–{oppScore}
      </span>
    </div>
  );
}

// ─── Standings Table ──────────────────────────────────────────────────────────

function StandingsTable({
  rows,
  color,
}: {
  rows: StandingRow[];
  color: string;
}) {
  if (!rows || rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    return b.gf - b.ga - (a.gf - a.ga);
  });

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ border: "1px solid #1f1f1f" }}
    >
      <table className="w-full text-xs">
        <thead>
          <tr style={{ background: "#141414" }}>
            {["#", "Club", "P", "W", "D", "L", "GD", "Pts"].map((h) => (
              <th
                key={h}
                className="py-2 px-2 text-left font-black uppercase tracking-widest text-gray-600 text-[9px]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => {
            const gd = row.gf - row.ga;
            return (
              <tr
                key={row.name}
                style={{
                  background: row.isPlayer
                    ? `${color}18`
                    : i % 2 === 0
                      ? "#0d0d0d"
                      : "#111",
                  borderLeft: row.isPlayer
                    ? `3px solid ${color}`
                    : "3px solid transparent",
                }}
              >
                <td
                  className="py-2 px-2 font-black"
                  style={{ color: i === 0 ? color : "#555" }}
                >
                  {i + 1}
                </td>
                <td className="py-2 px-2 font-bold text-white truncate max-w-[100px]">
                  {row.name}
                  {row.isPlayer ? " ★" : ""}
                </td>
                <td className="py-2 px-2 text-gray-500">{row.played}</td>
                <td className="py-2 px-2 text-green-500">{row.won}</td>
                <td className="py-2 px-2 text-gray-500">{row.drawn}</td>
                <td className="py-2 px-2 text-red-500">{row.lost}</td>
                <td className="py-2 px-2 text-gray-400">
                  {gd > 0 ? `+${gd}` : gd}
                </td>
                <td className="py-2 px-2 font-black text-white">{row.pts}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Competition Details Modal ────────────────────────────────────────────────

function CompetitionModal({
  compId,
  season,
  onClose,
}: {
  compId: CompetitionId;
  season: SeasonState;
  onClose: () => void;
}) {
  const comp = COMPETITION_CONFIG[compId];
  const rows = season.standings[compId] ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl overflow-hidden"
        style={{
          background: "#0e0e0e",
          border: "1px solid #1f1f1f",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-7 py-6 relative overflow-hidden"
          style={{ background: comp.accentColor }}
        >
          <div
            className="absolute inset-0 opacity-10 text-[180px] flex items-center justify-end pr-4 leading-none select-none pointer-events-none"
            style={{ color: comp.color }}
          >
            {comp.icon}
          </div>
          <div className="relative">
            <span
              className="text-[10px] font-black uppercase tracking-[0.2em] px-2 py-1 rounded-full"
              style={{ background: `${comp.color}22`, color: comp.color }}
            >
              {comp.shortName}
            </span>
            <h2 className="text-3xl font-black text-white mt-2 uppercase tracking-tight">
              {comp.name}
            </h2>
            <p className="text-sm mt-1" style={{ color: comp.color }}>
              {comp.format}
            </p>
          </div>
        </div>
        <div className="px-7 py-6 flex flex-col gap-6">
          <p className="text-sm text-gray-400 leading-relaxed">
            {comp.description}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Teams", value: `${comp.teams}` },
              { label: "Prize", value: formatMoney(comp.prize) },
              { label: "Season", value: `${season.year}/${season.year + 1}` },
            ].map((s) => (
              <div
                key={s.label}
                className="flex flex-col gap-1 p-3 rounded-xl"
                style={{ background: "#161616" }}
              >
                <span className="text-[9px] font-black uppercase tracking-widest text-gray-600">
                  {s.label}
                </span>
                <span className="text-sm font-black text-white">{s.value}</span>
              </div>
            ))}
          </div>
          {rows.length > 0 && (
            <div>
              <p
                className="text-[10px] font-black uppercase tracking-widest mb-2"
                style={{ color: comp.color }}
              >
                Standings
              </p>
              <StandingsTable rows={rows} color={comp.color} />
            </div>
          )}
        </div>
        <div className="px-7 pb-7">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest text-gray-400 transition-all hover:text-white"
            style={{ background: "#161616", border: "1px solid #222" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Season End Screen ────────────────────────────────────────────────────────

function SeasonEndScreen({
  season,
  onNewSeason,
}: {
  season: SeasonState;
  onNewSeason: () => void;
}) {
  const compIds: CompetitionId[] = ["league", "supercup", "cup", "continental"];
  const winners = compIds.map((cid) => {
    const rows = season.standings[cid] ?? [];
    const sorted = [...rows].sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      return b.gf - b.ga - (a.gf - a.ga);
    });
    return { compId: cid, winner: sorted[0] };
  });
  const playerWins = winners.filter((w) => w.winner?.isPlayer);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-5 py-16"
      style={{
        background: "#0a0a0a",
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
      }}
    >
      <div className="w-full max-w-lg flex flex-col items-center gap-8">
        <div className="text-8xl select-none">
          {playerWins.length > 0 ? "🏆" : "📋"}
        </div>
        <div className="text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600 mb-2">
            Season {season.year}/{season.year + 1}
          </p>
          <h1 className="text-5xl font-black uppercase tracking-tight text-white">
            Season Complete
          </h1>
          <p className="text-gray-500 text-sm mt-2 uppercase tracking-widest">
            {playerWins.length} trophy{playerWins.length !== 1 ? "ies" : ""} won
          </p>
        </div>
        <div className="w-full flex flex-col gap-3">
          {winners.map(({ compId, winner }) => {
            const comp = COMPETITION_CONFIG[compId];
            const isPlayerWinner = winner?.isPlayer;
            return (
              <div
                key={compId}
                className="flex items-center gap-4 px-5 py-4 rounded-2xl"
                style={{
                  background: isPlayerWinner ? `${comp.color}15` : "#0d0d0d",
                  border: `1px solid ${isPlayerWinner ? comp.color + "44" : "#161616"}`,
                }}
              >
                <span className="text-2xl w-8 text-center">{comp.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-black text-white block">
                    {comp.name}
                  </span>
                  <span
                    className="text-xs font-bold"
                    style={{ color: isPlayerWinner ? comp.color : "#555" }}
                  >
                    {winner ? `Winner: ${winner.name}` : "No data"}
                  </span>
                </div>
                {isPlayerWinner && (
                  <span
                    className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{ background: comp.color, color: "#000" }}
                  >
                    🏆 Won
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="w-full">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-2">
            Final League Table
          </p>
          <StandingsTable
            rows={season.standings.league ?? []}
            color={COMPETITION_CONFIG.league.color}
          />
        </div>
        <button
          onClick={onNewSeason}
          className="w-full py-4 rounded-2xl text-sm font-black uppercase tracking-widest text-black transition-all hover:scale-[1.02] active:scale-[0.98]"
          style={{ background: "#1D9E75" }}
        >
          ▶ Start New Season ({season.year + 1}/{season.year + 2})
        </button>
        <p className="text-[10px] text-gray-700 uppercase tracking-widest text-center">
          All squad and budget data carries over to the new season
        </p>
      </div>
    </div>
  );
}

// ─── Squad Readiness Warning ──────────────────────────────────────────────────

function SquadWarning({
  error,
  onGoToClub,
}: {
  error: string;
  onGoToClub: () => void;
}) {
  return (
    <div
      className="flex items-start gap-3 px-4 py-3 rounded-xl mt-3"
      style={{ background: "#2a0f0f", border: "1px solid #ef444433" }}
    >
      <span className="text-lg flex-shrink-0 mt-0.5">⚠️</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-1">
          Squad Issue
        </p>
        <p className="text-xs text-red-300 leading-snug">{error}</p>
      </div>
      <button
        onClick={onGoToClub}
        className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest"
        style={{ background: "#ef4444", color: "#fff" }}
      >
        Fix →
      </button>
    </div>
  );
}

// ─── Unavailable Players Summary ──────────────────────────────────────────────

function UnavailablePlayersBar({
  club,
}: {
  club: ReturnType<typeof loadClub>;
}) {
  const unavailable = club.players.filter(isPlayerUnavailable);
  if (unavailable.length === 0) return null;

  return (
    <div
      className="flex flex-col gap-2 px-4 py-3 rounded-xl mb-4"
      style={{ background: "#111", border: "1px solid #1f1f1f" }}
    >
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">
        Players Unavailable
      </p>
      <div className="flex flex-wrap gap-2">
        {unavailable.map((p) => {
          const reason = unavailableReason(p);
          const isInjured = p.status?.injured;
          return (
            <div
              key={p.id}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
              style={{
                background: isInjured ? "#1e3a5f" : "#2a0f0f",
                border: `1px solid ${isInjured ? "#3b82f644" : "#ef444433"}`,
              }}
            >
              <span className="text-sm">{isInjured ? "🚑" : "🟥"}</span>
              <span className="text-[10px] font-black text-white">
                {p.name.split(" ")[1] ?? p.name}
              </span>
              <span
                className="text-[9px] font-bold"
                style={{ color: isInjured ? "#60a5fa" : "#f87171" }}
              >
                {reason}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Match Card ───────────────────────────────────────────────────────────────

function MatchCard({
  match,
  isNext,
  clubName,
  clubColors,
  squadError,
  onPlay,
  onDetails,
}: {
  match: SeasonFixture;
  isNext: boolean;
  clubName: string;
  clubColors: { primary: string; secondary: string };
  squadError: string | null;
  onPlay: () => void;
  onDetails: () => void;
}) {
  const comp = COMPETITION_CONFIG[match.competitionId];
  const diff = DIFF_STYLE[match.difficulty];
  const isBlocked = !!squadError;

  return (
    <div
      className="relative rounded-2xl overflow-hidden transition-all duration-200"
      style={{
        background: isNext ? "#111" : "#0d0d0d",
        border: `1px solid ${isNext ? "#252525" : "#161616"}`,
        boxShadow: isNext
          ? "0 0 0 1px #222, 0 8px 32px rgba(0,0,0,0.5)"
          : "none",
      }}
    >
      {isNext && (
        <div
          className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
          style={{
            background: `linear-gradient(90deg, ${comp.color}, transparent)`,
          }}
        />
      )}

      <div
        className="flex items-center gap-2 px-5 py-2.5"
        style={{
          background: `${comp.color}12`,
          borderBottom: `1px solid ${comp.color}1a`,
        }}
      >
        <span className="text-base">{comp.icon}</span>
        <span
          className="text-[10px] font-black uppercase tracking-[0.18em]"
          style={{ color: comp.color }}
        >
          {comp.name}
        </span>
        <span className="text-[10px] text-gray-600 ml-auto font-bold">
          {match.matchday}
        </span>
      </div>

      <div className="px-5 py-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div
            className={`flex flex-col ${match.home ? "items-start" : "items-start opacity-60"}`}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black mb-1.5"
              style={{
                background: clubColors.primary,
                color: clubColors.secondary,
              }}
            >
              {clubName.slice(0, 2).toUpperCase()}
            </div>
            <span className="text-xs font-black text-white leading-tight">
              {clubName}
            </span>
            {match.home && (
              <span className="text-[9px] font-bold text-green-500 uppercase tracking-widest mt-0.5">
                Home
              </span>
            )}
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-black text-gray-700 uppercase tracking-widest">
              vs
            </span>
            <span className="text-[9px] text-gray-600">{match.date}</span>
          </div>
          <div
            className={`flex flex-col ${!match.home ? "items-end" : "items-end opacity-60"}`}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-xl mb-1.5"
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
            >
              {match.opponentFlag}
            </div>
            <span className="text-xs font-black text-white leading-tight text-right">
              {match.opponent}
            </span>
            {!match.home && (
              <span className="text-[9px] font-bold text-yellow-500 uppercase tracking-widest mt-0.5">
                Away
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span
            className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full"
            style={{ background: diff.bg, color: diff.color }}
          >
            {match.difficulty}
          </span>
          <span className="text-[10px] text-gray-600">📍 {match.venue}</span>
        </div>

        {/* Squad warning inline */}
        {isBlocked && isNext && (
          <div
            className="flex items-start gap-2 px-3 py-2 rounded-xl mb-3"
            style={{ background: "#2a0f0f", border: "1px solid #ef444433" }}
          >
            <span className="text-sm flex-shrink-0">⚠️</span>
            <p className="text-[10px] text-red-300 leading-snug">
              {squadError}
            </p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={isBlocked ? undefined : onPlay}
            disabled={isBlocked}
            title={isBlocked ? (squadError ?? undefined) : undefined}
            className="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              background: isBlocked ? "#333" : isNext ? comp.color : "#1a1a1a",
              border: isNext || isBlocked ? "none" : "1px solid #2a2a2a",
            }}
          >
            {isBlocked ? "⚠ Fix Squad First" : "▶ Play Match"}
          </button>
          <button
            onClick={onDetails}
            className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: "#161616",
              color: comp.color,
              border: `1px solid ${comp.color}33`,
            }}
          >
            {comp.icon}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Matches Page ────────────────────────────────────────────────────────

export default function MatchesPage() {
  const navigate = useNavigate();
  const club = loadClub();
  const colors = club.colors ?? { primary: "#1D9E75", secondary: "#ffffff" };

  const [season, setSeason] = useState<SeasonState>(() =>
    loadSeason(club.name),
  );
  const [detailsComp, setDetailsComp] = useState<CompetitionId | null>(null);
  const [filter, setFilter] = useState<CompetitionId | "all">("all");

  const recentResults = loadResults().slice(0, 5);

  const refreshSeason = useCallback(() => {
    const fresh = loadSeason(club.name);
    setSeason(fresh);
  }, [club.name]);

  if (season.seasonComplete) {
    return (
      <SeasonEndScreen
        season={season}
        onNewSeason={() => {
          const next = startNewSeason(club.name);
          setSeason(next);
        }}
      />
    );
  }

  const remaining = season.fixtures.filter((f) => !f.played);
  const visible =
    filter === "all"
      ? remaining
      : remaining.filter((f) => f.competitionId === filter);

  // Check squad readiness once for all cards
  const squadError = squadReadinessError(club);

  const handlePlay = (match: SeasonFixture) => {
    // Double-check readiness before navigating
    const err = squadReadinessError(club);
    if (err) return; // blocked

    const startingXI = club.players
      .filter((p) => p.position !== null)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    const matchContext = {
      fixtureId: match.id,
      matchId: match.id,
      competitionId: match.competitionId,
      competitionName: match.competitionName,
      playerTeam: match.home ? "home" : "away",
      homeTeam: match.home ? club.name : match.opponent,
      awayTeam: match.home ? match.opponent : club.name,
      homeColor: match.home ? colors.primary : match.opponentColor,
      homeSecondary: match.home ? colors.secondary : "#ffffff",
      awayColor: match.home ? match.opponentColor : colors.primary,
      awaySecondary: match.home ? "#ffffff" : colors.secondary,
      playerAvgSkills: computeClubAvgSkills(club.players),
      difficulty: match.difficulty,
      startingXI,
    };

    navigate("/", { state: { matchContext } });
  };

  const compIds = [
    "league",
    "supercup",
    "cup",
    "continental",
  ] as CompetitionId[];
  const playedCount = season.fixtures.filter((f) => f.played).length;
  const totalCount = season.fixtures.length;

  return (
    <div
      className="min-h-screen"
      style={{
        background: "#0a0a0a",
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
      }}
    >
      {detailsComp && (
        <CompetitionModal
          compId={detailsComp}
          season={season}
          onClose={() => setDetailsComp(null)}
        />
      )}

      <Navbar />

      <div className="px-5 sm:px-8 pt-8 pb-20 max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-7">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-5xl font-black uppercase tracking-tight text-white">
              Fixtures
            </h1>
            <span
              className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full"
              style={{ background: "#161616", color: "#555" }}
            >
              Season {season.year}/{season.year + 1}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <p className="text-gray-500 text-sm uppercase tracking-widest">
              {remaining.length} remaining · {playedCount}/{totalCount} played
            </p>
            <div
              className="flex-1 h-1 rounded-full overflow-hidden"
              style={{ background: "#1a1a1a" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(playedCount / totalCount) * 100}%`,
                  background: "#1D9E75",
                }}
              />
            </div>
          </div>
        </div>

        {/* Unavailable players bar */}
        <UnavailablePlayersBar club={club} />

        {/* Global squad error (top level) */}
        {squadError && (
          <SquadWarning
            error={squadError}
            onGoToClub={() => navigate("/club")}
          />
        )}

        {/* Recent Results */}
        {recentResults.length > 0 && (
          <div className="mb-7 mt-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-3">
              Recent Results
            </p>
            <div className="flex flex-col gap-2">
              {recentResults.map((r) => (
                <ResultBadge key={r.id} result={r} />
              ))}
            </div>
          </div>
        )}

        {/* Filter pills */}
        <div className="flex gap-2 flex-wrap mb-7 mt-5">
          <button
            onClick={() => setFilter("all")}
            className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all"
            style={{
              background: filter === "all" ? "#ffffff" : "#1a1a1a",
              color: filter === "all" ? "#000" : "#666",
            }}
          >
            All
          </button>
          {compIds.map((cid) => {
            const c = COMPETITION_CONFIG[cid];
            const count = remaining.filter(
              (f) => f.competitionId === cid,
            ).length;
            return (
              <button
                key={cid}
                onClick={() => setFilter(cid)}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all"
                style={{
                  background: filter === cid ? c.color : "#1a1a1a",
                  color: filter === cid ? "#000" : c.color,
                  border: `1px solid ${filter === cid ? c.color : "#222"}`,
                }}
              >
                {c.icon} {c.shortName}{" "}
                {count > 0 && <span className="opacity-70">({count})</span>}
              </button>
            );
          })}
        </div>

        {/* Match cards */}
        <div className="flex flex-col gap-4">
          {visible.map((match, i) => (
            <MatchCard
              key={match.id}
              match={match}
              isNext={i === 0 && filter === "all"}
              clubName={club.name}
              clubColors={colors}
              squadError={squadError}
              onPlay={() => handlePlay(match)}
              onDetails={() => setDetailsComp(match.competitionId)}
            />
          ))}
          {visible.length === 0 && (
            <div className="text-center py-20 text-gray-600 font-black uppercase tracking-widest">
              {remaining.length === 0
                ? "All matches played this season!"
                : "No remaining fixtures in this competition"}
            </div>
          )}
        </div>

        {/* Competition standings legend */}
        <div
          className="mt-10 rounded-2xl p-5"
          style={{ background: "#0d0d0d", border: "1px solid #161616" }}
        >
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-4">
            Standings
          </p>
          <div className="flex flex-col gap-6">
            {compIds.map((cid) => {
              const c = COMPETITION_CONFIG[cid];
              const rows = season.standings[cid] ?? [];
              const playerRow = rows.find((r) => r.isPlayer);
              return (
                <div key={cid}>
                  <button
                    onClick={() => setDetailsComp(cid)}
                    className="flex items-center gap-3 mb-3 w-full text-left hover:opacity-80 transition-opacity"
                  >
                    <span className="text-xl">{c.icon}</span>
                    <span className="text-sm font-black text-white">
                      {c.name}
                    </span>
                    {playerRow && (
                      <span
                        className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ml-auto"
                        style={{ background: `${c.color}22`, color: c.color }}
                      >
                        {playerRow.pts} pts · {playerRow.played} played
                      </span>
                    )}
                  </button>
                  <StandingsTable rows={rows} color={c.color} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
