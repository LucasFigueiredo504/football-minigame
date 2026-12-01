import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  loadClub,
  saveClub,
  loadSeason,
  startNewSeason,
  formatMoney,
  loadResults,
  COMPETITION_CONFIG,
  squadReadinessError,
  isPlayerUnavailable,
  unavailableReason,
  getSeasonSalary,
  getNewSeasonBlockReason,
  MINIMUM_SQUAD_SIZE,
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
import { useI18n } from "../lib/i18n";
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
  const { t } = useI18n();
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
            {[ "#", t("club"), t("playedShort"), t("wonShort"), t("drawnShort"), t("lostShort"), t("goalsDiff"), t("points")].map((h) => (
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
  const { t } = useI18n();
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
              { label: t("teams"), value: `${comp.teams}` },
              { label: t("prize"), value: formatMoney(comp.prize) },
              { label: t("season"), value: `${season.year}/${season.year + 1}` },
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
  club,
  onNewSeason,
  onGoToClub,
}: {
  season: SeasonState;
  club: ReturnType<typeof loadClub>;
  onNewSeason: () => void;
  onGoToClub: () => void;
}) {
  const { t } = useI18n();
  const blockReason = getNewSeasonBlockReason(club);
  const salary = getSeasonSalary(club);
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
            {t("season")} {season.year}/{season.year + 1}
          </p>
          <h1 className="text-5xl font-black uppercase tracking-tight text-white">
            {t("seasonComplete")}
          </h1>
          <p className="text-gray-500 text-sm mt-2 uppercase tracking-widest">
            {playerWins.length} {playerWins.length === 1 ? t("trophy") : t("trophies")} {t("won")}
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
                    {winner ? `${t("winner")}: ${winner.name}` : t("noData")}
                  </span>
                </div>
                {isPlayerWinner && (
                  <span
                    className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{ background: comp.color, color: "#000" }}
                  >
                    🏆 {t("won")}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="w-full">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-2">
            {t("finalTable")}
          </p>
          <StandingsTable
            rows={season.standings.league ?? []}
            color={COMPETITION_CONFIG.league.color}
          />
        </div>
        <div
          className="w-full rounded-2xl px-5 py-4"
          style={{ background: "#111", border: "1px solid #222" }}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                    {t("squad")}
              </p>
              <p className="text-sm font-black text-white">
                {club.players.length} / {MINIMUM_SQUAD_SIZE} {t("minimumSquad")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                {t("salary")}
              </p>
              <p className="text-sm font-black text-white">{formatMoney(salary)}</p>
            </div>
          </div>
          {blockReason && (
            <p className="mt-3 text-xs font-bold text-red-400 leading-relaxed">
              ⚠ {club.players.length < MINIMUM_SQUAD_SIZE
                ? t("needPlayers")
                : `${formatMoney(salary - club.budget)} ${t("needSalary")}`}
            </p>
          )}
        </div>
        {blockReason && (
          <button
            onClick={onGoToClub}
            className="w-full py-3 rounded-2xl text-sm font-black uppercase tracking-widest text-white"
            style={{ background: "#1a1a1a", border: "1px solid #333" }}
          >
            {t("goToClub")}
          </button>
        )}
        <button
          onClick={blockReason ? undefined : onNewSeason}
          disabled={!!blockReason}
          className="w-full py-4 rounded-2xl text-sm font-black uppercase tracking-widest text-black transition-all hover:scale-[1.02] active:scale-[0.98]"
          style={{ background: blockReason ? "#333" : "#1D9E75" }}
        >
          ▶ {t("startNewSeason")} ({season.year + 1}/{season.year + 2})
        </button>
        <p className="text-[10px] text-gray-700 uppercase tracking-widest text-center">
          {t("carriesOver")}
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
  const { t } = useI18n();
  return (
    <div
      className="flex items-start gap-3 px-4 py-3 rounded-xl mt-3"
      style={{ background: "#2a0f0f", border: "1px solid #ef444433" }}
    >
      <span className="text-lg flex-shrink-0 mt-0.5">⚠️</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-1">
          {t("squadIssue")}
        </p>
        <p className="text-xs text-red-300 leading-snug">{error}</p>
      </div>
      <button
        onClick={onGoToClub}
        className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest"
        style={{ background: "#ef4444", color: "#fff" }}
      >
        {t("fix")} →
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
  const { t } = useI18n();
  const unavailable = club.players.filter(isPlayerUnavailable);
  if (unavailable.length === 0) return null;

  return (
    <div
      className="flex flex-col gap-2 px-4 py-3 rounded-xl mb-4"
      style={{ background: "#111", border: "1px solid #1f1f1f" }}
    >
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">
        {t("playersUnavailable")}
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
  const { t } = useI18n();
  const comp = COMPETITION_CONFIG[match.competitionId];
  const diff = DIFF_STYLE[match.difficulty];
  const isBlocked = !!squadError;
  const isUnavailable = !isNext;
  const cannotPlay = isBlocked || isUnavailable;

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
                {t("home")}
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
                {t("away")}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span
            className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full"
            style={{ background: diff.bg, color: diff.color }}
          >
            {match.difficulty === "Easy"
              ? t("easy")
              : match.difficulty === "Medium"
                ? t("medium")
                : match.difficulty === "Hard"
                  ? t("hard")
                  : t("elite")}
          </span>
          <span className="text-[10px] text-gray-600">📍 {match.venue}</span>
        </div>

        {/* Availability and squad warnings */}
        {isUnavailable && (
          <div
            className="flex items-start gap-2 px-3 py-2 rounded-xl mb-3"
            style={{ background: "#1a1a1a", border: "1px solid #333" }}
          >
            <span className="text-sm flex-shrink-0">🔒</span>
            <p className="text-[10px] text-gray-400 leading-snug">
              {t("nextMatchAvailable")}
            </p>
          </div>
        )}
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
            onClick={cannotPlay ? undefined : onPlay}
            disabled={cannotPlay}
            title={isBlocked ? (squadError ?? undefined) : isUnavailable ? t("nextMatchAvailable") : undefined}
            className="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              background: cannotPlay ? "#333" : comp.color,
              border: cannotPlay ? "none" : "1px solid #2a2a2a",
            }}
          >
            {isUnavailable
              ? `🔒 ${t("matchOfTheDay")}`
              : isBlocked
                ? `⚠ ${t("fixSquad")}`
                : `▶ ${t("playMatch")}`}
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
  const { t } = useI18n();
  const club = loadClub();
  const colors = club.colors ?? { primary: "#1D9E75", secondary: "#ffffff" };

  const [season, setSeason] = useState<SeasonState>(() =>
    loadSeason(club.name),
  );
  const [detailsComp, setDetailsComp] = useState<CompetitionId | null>(null);
  const [standingComp, setStandingComp] = useState<CompetitionId>("league");

  const recentResults = loadResults().slice(0, 5);

  useEffect(() => {
    const nextMatch = season.fixtures.find((fixture) => !fixture.played);
    if (nextMatch) setStandingComp(nextMatch.competitionId);
  }, [season.fixtures]);

  if (season.seasonComplete) {
    return (
      <SeasonEndScreen
        season={season}
        club={club}
        onGoToClub={() => navigate("/club")}
        onNewSeason={() => {
          if (getNewSeasonBlockReason(club)) return;
          const salary = getSeasonSalary(club);
          const paidClub = { ...club, budget: club.budget - salary };
          saveClub(paidClub);
          const next = startNewSeason(paidClub.name);
          setSeason(next);
        }}
      />
    );
  }

  const remaining = season.fixtures.filter((f) => !f.played);

  // Check squad readiness once for all cards
  const squadError = squadReadinessError(club);

  const handlePlay = (match: SeasonFixture) => {
    const firstRemaining = season.fixtures.find((fixture) => !fixture.played);
    if (!firstRemaining || firstRemaining.id !== match.id) return;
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

      <div className="px-5 sm:px-8 pt-8 pb-20 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="mb-7">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-5xl font-black uppercase tracking-tight text-white">
              {t("fixtures")}
            </h1>
            <span
              className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full"
              style={{ background: "#161616", color: "#555" }}
            >
              {t("season")} {season.year}/{season.year + 1}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <p className="text-gray-500 text-sm uppercase tracking-widest">
              {remaining.length} {t("remaining")} · {playedCount}/{totalCount} {t("played")}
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

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(280px,0.9fr)_minmax(280px,1fr)_minmax(420px,1.35fr)] gap-5 items-start">
          {/* Next matches */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                {t("nextMatches")}
              </p>
              <span className="text-[10px] font-bold text-gray-600">
                {remaining.length} {t("remaining")}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {remaining.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  isNext={match.id === remaining[0]?.id}
                  clubName={club.name}
                  clubColors={colors}
                  squadError={squadError}
                  onPlay={() => handlePlay(match)}
                  onDetails={() => setDetailsComp(match.competitionId)}
                />
              ))}
              {remaining.length === 0 && (
                <div className="text-center py-16 text-gray-600 font-black uppercase tracking-widest text-xs">
                  {t("allMatchesPlayed")}
                </div>
              )}
            </div>
          </section>

          {/* Match history */}
          <section>
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">
              {t("history")}
            </p>
            {recentResults.length > 0 ? (
              <div className="flex flex-col gap-2">
                {recentResults.map((r) => (
                  <ResultBadge key={r.id} result={r} />
                ))}
              </div>
            ) : (
              <div
                className="rounded-2xl px-5 py-12 text-center text-xs font-black uppercase tracking-widest text-gray-600"
                style={{ background: "#0d0d0d", border: "1px solid #161616" }}
              >
                {t("noData")}
              </div>
            )}
          </section>

          {/* Competition standings */}
          <section
            className="rounded-2xl p-4 sticky top-4"
            style={{ background: "#0d0d0d", border: "1px solid #161616" }}
          >
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">
              {t("standings")}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-1.5 mb-4">
              {compIds.map((cid) => {
                const c = COMPETITION_CONFIG[cid];
                const active = standingComp === cid;
                return (
                  <button
                    key={cid}
                    onClick={() => setStandingComp(cid)}
                    className="px-2 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
                    title={c.name}
                    style={{
                      background: active ? c.color : "#161616",
                      color: active ? "#000" : c.color,
                      border: `1px solid ${active ? c.color : "#222"}`,
                    }}
                  >
                    {c.icon} {c.shortName}
                  </button>
                );
              })}
            </div>
            {(() => {
              const c = COMPETITION_CONFIG[standingComp];
              const rows = season.standings[standingComp] ?? [];
              const playerRow = rows.find((r) => r.isPlayer);
              return (
                <div>
                  <button
                    onClick={() => setDetailsComp(standingComp)}
                    className="flex items-center gap-3 mb-3 w-full text-left"
                  >
                    <span className="text-xl">{c.icon}</span>
                    <span className="text-sm font-black text-white">{c.name}</span>
                    {playerRow && (
                      <span
                        className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ml-auto"
                        style={{ background: `${c.color}22`, color: c.color }}
                      >
                        {playerRow.pts} {t("points")} · {playerRow.played} {t("played")}
                      </span>
                    )}
                  </button>
                  <StandingsTable rows={rows} color={c.color} />
                </div>
              );
            })()}
          </section>
        </div>
      </div>
    </div>
  );
}
