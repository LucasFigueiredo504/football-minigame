import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import {
  saveResult,
  loadSeason,
  saveSeason,
  updateStandingsAfterMatch,
  loadClub,
  saveClub,
  generateMatchEvents,
  applyMatchEventsToClub,
  tickPlayerStatuses,
} from "./lib/store";
import type { MatchResult, MatchEvent, ClubPlayer } from "./lib/store";
import { useI18n } from "./lib/i18n";
interface Skills {
  atk: number;
  def: number;
  mid: number;
}
interface Player {
  id: number;
  team: "A" | "B";
  role: "GK" | "DEF" | "MID" | "ATT";
  col: string;
  secondaryCol: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  speed: number;
  hasBall: boolean;
  kickCooldown: number;
  skills: Skills;
  clubPlayerId?: string; // maps canvas player back to real club player
}
interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: Player | null;
}
interface GameState {
  teamA: Player[];
  teamB: Player[];
  ball: Ball;
  flash: number;
  flashMsg: string;
  flashColor: string;
}
interface MatchContext {
  fixtureId?: string;
  matchId: string;
  competitionId: string;
  competitionName: string;
  playerTeam: "home" | "away";
  homeTeam: string;
  awayTeam: string;
  homeColor: string;
  homeSecondary: string;
  awayColor: string;
  awaySecondary: string;
  playerAvgSkills: Skills;
  difficulty: "Easy" | "Medium" | "Hard" | "Elite";
  // Roster for event mapping (player team A positions in order)
  startingXI?: ClubPlayer[];
}

const DEFAULT_CONTEXT: MatchContext = {
  matchId: "demo",
  competitionId: "league",
  competitionName: "Premier Division",
  playerTeam: "home",
  homeTeam: "Verde FC",
  awayTeam: "Coral United",
  homeColor: "#1D9E75",
  homeSecondary: "#ffffff",
  awayColor: "#D85A30",
  awaySecondary: "#ffffff",
  playerAvgSkills: { atk: 65, def: 65, mid: 65 },
  difficulty: "Medium",
};

const DIFFICULTY_SCALE: Record<string, number> = {
  Easy: 0.72,
  Medium: 0.88,
  Hard: 1.05,
  Elite: 1.22,
};

const W = 800,
  H = 520,
  GW = 90,
  GX = 14,
  PR = 8,
  BR = 6;
const MATCH_DURATION = 60;

// ── Card/Event banner types ──
interface LiveEvent {
  id: number;
  type: "yellow" | "red" | "injury";
  playerName: string;
  minute: number;
}

function generateSkills(
  role: "GK" | "DEF" | "MID" | "ATT",
  baseSkills: Skills,
  scale: number,
): Skills {
  const jitter = () => Math.floor((Math.random() - 0.5) * 20);
  const clamp = (v: number) => Math.max(30, Math.min(99, v));
  return {
    atk: clamp(Math.round(baseSkills.atk * scale) + jitter()),
    def: clamp(Math.round(baseSkills.def * scale) + jitter()),
    mid: clamp(Math.round(baseSkills.mid * scale) + jitter()),
  };
}
function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function moveToward(p: Player, tx: number, ty: number, spd: number) {
  const d = Math.hypot(tx - p.x, ty - p.y);
  if (d < 1) return;
  const acc = d > 100 ? 0.45 : 0.35;
  const bonus = (p.skills.atk + p.skills.mid) / 1000;
  p.vx += ((tx - p.x) / d) * spd * (acc + bonus);
  p.vy += ((ty - p.y) / d) * spd * (acc + bonus);
}
function findPassTarget(from: Player, squad: Player[], opps: Player[]) {
  const fwd = from.team === "A" ? 1 : -1;
  let best: Player | null = null,
    bestScore = -Infinity;
  squad.forEach((t) => {
    if (t === from || t.role === "GK") return;
    const d = distance(from, t);
    if (d < 40) return;
    const vt = 30 - from.skills.mid / 5;
    const blocked = opps.some((o) => {
      const dot =
        ((o.x - from.x) * (t.x - from.x) + (o.y - from.y) * (t.y - from.y)) /
        (d * d);
      if (dot <= 0 || dot >= 1) return false;
      const px = from.x + dot * (t.x - from.x),
        py = from.y + dot * (t.y - from.y);
      return Math.hypot(o.x - px, o.y - py) < vt;
    });
    if (blocked) return;
    const score =
      (t.x - from.x) * fwd * (from.skills.mid / 15) + Math.random() * 30;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  });
  return best;
}
function shoot(from: Player, ball: Ball, setEvent: (s: string) => void) {
  ball.owner = null;
  from.hasBall = false;
  from.kickCooldown = 60;
  const gx = from.team === "A" ? W : 0;
  const accuracy = (100 - from.skills.atk) * 0.7;
  const dx = gx - from.x,
    dy = H / 2 + (Math.random() - 0.5) * accuracy - from.y;
  const len = Math.hypot(dx, dy) || 1,
    pwr = 12 + from.skills.atk / 30;
  ball.vx = (dx / len) * pwr;
  ball.vy = (dy / len) * pwr;
  setEvent("⚽ Shot on Goal!");
}
function passBall(
  from: Player,
  to: Player,
  ball: Ball,
  setEvent: (s: string) => void,
) {
  ball.owner = null;
  from.hasBall = false;
  from.kickCooldown = 20;
  const pwr = 10 + from.skills.mid / 50;
  const dx = to.x + to.vx * 15 - from.x,
    dy = to.y + to.vy * 15 - from.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * pwr;
  ball.vy = (dy / len) * pwr;
  setEvent("🎯 Through Ball!");
}
function kickoff(
  teamA: Player[],
  teamB: Player[],
  ball: Ball,
  serve: "A" | "B",
) {
  [...teamA, ...teamB].forEach((p) => {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.kickCooldown = 0;
  });
  ball.x = W / 2;
  ball.y = H / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  const k = serve === "A" ? teamA[9] : teamB[9];
  ball.owner = k;
  k.hasBall = true;
}
function getClosestToBall(players: Player[], ball: Ball): Player | null {
  let best: Player | null = null,
    bd = Infinity;
  players.forEach((p) => {
    if (p.role !== "GK") {
      const dd = distance(p, ball);
      if (dd < bd) {
        bd = dd;
        best = p;
      }
    }
  });
  return best;
}
function makeTeam(
  team: "A" | "B",
  color: string,
  secondaryColor: string,
  avgSkills: Skills,
  diffScale: number,
  startingXI?: ClubPlayer[],
): Player[] {
  const flip = team === "B";
  const positions: {
    rx: number;
    ry: number;
    role: "GK" | "DEF" | "MID" | "ATT";
  }[] = [
    { rx: 0.05, ry: 0.5, role: "GK" },
    { rx: 0.15, ry: 0.25, role: "DEF" },
    { rx: 0.15, ry: 0.75, role: "DEF" },
    { rx: 0.25, ry: 0.4, role: "DEF" },
    { rx: 0.25, ry: 0.6, role: "DEF" },
    { rx: 0.45, ry: 0.3, role: "MID" },
    { rx: 0.45, ry: 0.5, role: "MID" },
    { rx: 0.45, ry: 0.7, role: "MID" },
    { rx: 0.65, ry: 0.2, role: "ATT" },
    { rx: 0.7, ry: 0.5, role: "ATT" },
    { rx: 0.65, ry: 0.8, role: "ATT" },
  ];
  return positions.map((p, i) => {
    const hx = flip ? (1 - p.rx) * W : p.rx * W;
    const hy = p.ry * H;
    const s = generateSkills(p.role, avgSkills, team === "A" ? 1.0 : diffScale);
    const clubPlayer = startingXI?.[i];
    return {
      id: i,
      team,
      role: p.role,
      col: color,
      secondaryCol: secondaryColor,
      x: hx,
      y: hy,
      homeX: hx,
      homeY: hy,
      vx: 0,
      vy: 0,
      speed:
        p.role === "ATT"
          ? 2.3 + s.atk / 100
          : p.role === "GK"
            ? 1.5
            : 1.9 + s.def / 100,
      hasBall: false,
      kickCooldown: 0,
      skills: clubPlayer ? clubPlayer.skills : s,
      clubPlayerId: clubPlayer?.id,
    };
  });
}

function drawPitch(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#277a38";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#277a38" : "#247235";
    ctx.fillRect((i * W) / 8, 0, W / 8, H);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.strokeRect(GX, GX, W - GX * 2, H - GX * 2);
  ctx.beginPath();
  ctx.moveTo(W / 2, GX);
  ctx.lineTo(W / 2, H - GX);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(GX, H / 2 - 100, 120, 200);
  ctx.strokeRect(W - 134, H / 2 - 100, 120, 200);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, H / 2 - GW / 2, GX, GW);
  ctx.strokeRect(W - GX, H / 2 - GW / 2, GX, GW);
}
function drawPlayer(ctx: CanvasRenderingContext2D, p: Player) {
  ctx.shadowBlur = p.hasBall ? 14 : 0;
  ctx.shadowColor = "yellow";
  ctx.beginPath();
  ctx.arc(p.x, p.y, PR, 0, Math.PI * 2);
  ctx.fillStyle = p.col;
  ctx.fill();
  ctx.strokeStyle = p.hasBall ? "yellow" : p.secondaryCol;
  ctx.lineWidth = p.hasBall ? 2.5 : 1.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = p.secondaryCol;
  ctx.font = "bold 8px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((p.id + 1).toString(), p.x, p.y + 3);
}
function drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
  ctx.shadowBlur = 8;
  ctx.shadowColor = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BR, 0, Math.PI * 2);
  ctx.fillStyle = "white";
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// ─── Live Event Banner ────────────────────────────────────────────────────────
function LiveEventBanner({ events }: { events: LiveEvent[] }) {
  const { t } = useI18n();
  if (events.length === 0) return null;
  const latest = events[events.length - 1];
  const config = {
    yellow: {
      icon: "🟨",
    label: t("yellowCard"),
      bg: "#b45309",
      color: "#fef08a",
    },
    red: { icon: "🟥", label: t("redCard"), bg: "#991b1b", color: "#fecaca" },
    injury: { icon: "🚑", label: t("injured"), bg: "#1e3a5f", color: "#bfdbfe" },
  }[latest.type];

  return (
    <div
      className="absolute top-2 left-1/2 z-30 px-4 py-2 rounded-xl flex items-center gap-2 shadow-2xl"
      style={{
        transform: "translateX(-50%)",
        background: config.bg,
        border: `1px solid ${config.color}44`,
        animation: "slideDown 0.3s ease-out",
      }}
    >
      <span className="text-lg">{config.icon}</span>
      <div>
        <span
          className="text-xs font-black uppercase tracking-widest"
          style={{ color: config.color }}
        >
          {config.label}
        </span>
        <span className="text-xs text-white ml-2 font-bold">
          {latest.playerName}
        </span>
        <span className="text-[10px] text-white/50 ml-1">{latest.minute}'</span>
      </div>
      <style>{`@keyframes slideDown { from { opacity: 0; transform: translateX(-50%) translateY(-10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }`}</style>
    </div>
  );
}

// ─── Goal Celebration Overlay ─────────────────────────────────────────────────
function GoalOverlay({
  teamName,
  teamColor,
  count,
}: {
  teamName: string;
  teamColor: string;
  count: number;
}) {
  const { t } = useI18n();
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none"
      style={{ background: "rgba(0,0,0,0.78)", backdropFilter: "blur(3px)" }}
    >
      <div
        className="text-6xl font-black uppercase tracking-[0.2em] mb-2"
        style={{
          color: teamColor,
          textShadow: `0 0 60px ${teamColor}, 0 0 20px ${teamColor}`,
          animation: "goalPop 0.4s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        ⚽ {t("goal")}
      </div>
      <div className="text-xl font-black uppercase tracking-[0.3em] text-white mb-6 opacity-80">
        {teamName}
      </div>
      <div
        key={count}
        className="text-8xl font-black tabular-nums"
        style={{
          color: count === 1 ? teamColor : "white",
          textShadow:
            count === 1
              ? `0 0 40px ${teamColor}`
              : "0 0 20px rgba(255,255,255,0.3)",
          animation: "countPop 0.9s ease-out",
        }}
      >
        {count > 0 ? count : "GO!"}
      </div>
      <div className="text-xs font-bold uppercase tracking-[0.4em] text-gray-500 mt-3">
        {t("resuming")}
      </div>
      <style>{`
        @keyframes goalPop { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes countPop { 0% { transform: scale(1.6); opacity: 0.4; } 60% { transform: scale(0.95); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
      `}</style>
    </div>
  );
}

// ─── Kickoff Countdown Overlay ────────────────────────────────────────────────
function CountdownOverlay({
  homeTeam,
  awayTeam,
  homeColor,
  awayColor,
  homeSecondary,
  awaySecondary,
  count,
}: {
  homeTeam: string;
  awayTeam: string;
  homeColor: string;
  awayColor: string;
  homeSecondary: string;
  awaySecondary: string;
  count: number;
}) {
  const { t } = useI18n();
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(2px)" }}
    >
      <div className="flex items-center gap-8 mb-8">
        <div className="flex flex-col items-center gap-2">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-black border-4"
            style={{
              background: homeColor,
              color: homeSecondary,
              borderColor: homeSecondary,
            }}
          >
            {homeTeam.slice(0, 2).toUpperCase()}
          </div>
          <span className="text-sm font-black text-white uppercase tracking-wider">
            {homeTeam}
          </span>
          <span className="text-[10px] text-green-400 font-bold uppercase tracking-widest">
            {t("home")}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-3xl font-black text-gray-600 mb-1">vs</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-black border-4"
            style={{
              background: awayColor,
              color: awaySecondary,
              borderColor: awaySecondary,
            }}
          >
            {awayTeam.slice(0, 2).toUpperCase()}
          </div>
          <span className="text-sm font-black text-white uppercase tracking-wider">
            {awayTeam}
          </span>
          <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest">
            {t("away")}
          </span>
        </div>
      </div>
      <div
        key={count}
        className="text-9xl font-black tabular-nums"
        style={{
          color: count === 1 ? "#1D9E75" : "white",
          animation: "countPop 0.9s ease-out",
          textShadow:
            count === 1 ? "0 0 40px #1D9E75" : "0 0 20px rgba(255,255,255,0.3)",
        }}
      >
        {count > 0 ? count : "GO!"}
      </div>
      <style>{`@keyframes countPop { 0% { transform: scale(1.6); opacity: 0.4; } 60% { transform: scale(0.95); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }`}</style>
    </div>
  );
}

// ─── Post-Match Events Panel ──────────────────────────────────────────────────
function MatchEventsPanel({ events }: { events: MatchEvent[] }) {
  const { t } = useI18n();
  if (events.length === 0) return null;
  return (
    <div className="mt-4 w-full max-w-[800px]">
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-2">
        {t("matchReport")}
      </p>
      <div className="flex flex-col gap-1.5">
        {[...events]
          .sort((a, b) => a.minute - b.minute)
          .map((ev, i) => {
            const cfg = {
              yellow: { icon: "🟨", label: t("yellowCard"), color: "#fbbf24" },
              red: { icon: "🟥", label: t("redCard"), color: "#ef4444" },
              injury: { icon: "🚑", label: t("injury"), color: "#60a5fa" },
            }[ev.type];
            return (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2 rounded-lg"
                style={{ background: "#111", border: "1px solid #1a1a1a" }}
              >
                <span className="text-sm">{cfg.icon}</span>
                <span className="text-xs font-black text-white">
                  {ev.playerName}
                </span>
                <span
                  className="text-[10px] font-bold"
                  style={{ color: cfg.color }}
                >
                  {cfg.label}
                </span>
                <span className="text-[10px] text-gray-600 ml-auto">
                  {ev.minute}'
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function ResultOverlay({
  scoreA,
  scoreB,
  ctx,
  onBack,
  onNextMatch,
  hasNextMatch,
  matchEvents,
}: {
  scoreA: number;
  scoreB: number;
  ctx: MatchContext;
  onBack: () => void;
  onNextMatch: () => void;
  hasNextMatch: boolean;
  matchEvents: MatchEvent[];
}) {
  const { t } = useI18n();
  const isPlayerTeamA = ctx.playerTeam === "home";
  const isDraw = scoreA === scoreB;
  const teamAWins = scoreA > scoreB;
  const playerWins = isPlayerTeamA ? teamAWins : !teamAWins;
  const outcomeLabel = isDraw
    ? t("draw")
    : playerWins
      ? t("victory")
      : t("defeat");
  const outcomeColor = isDraw ? "#fbbf24" : playerWins ? "#1D9E75" : "#D85A30";

  const yellowEvents = matchEvents.filter((e) => e.type === "yellow");
  const redEvents = matchEvents.filter((e) => e.type === "red");
  const injuryEvents = matchEvents.filter((e) => e.type === "injury");

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center rounded-lg z-10 overflow-y-auto"
      style={{ background: "rgba(0,0,0,0.94)" }}
    >
      <p className="text-xs font-bold tracking-[0.4em] text-gray-500 mb-4 uppercase">
        {t("fullTime")}
      </p>
      <div className="flex items-center gap-8 mb-5">
        <div className="flex flex-col items-center">
          <span
            className="text-xs font-bold tracking-widest uppercase mb-1"
            style={{ color: ctx.homeColor }}
          >
            {ctx.homeTeam}
          </span>
          <span
            className="text-7xl font-black tabular-nums"
            style={{ color: ctx.homeColor }}
          >
            {scoreA}
          </span>
        </div>
        <span className="text-4xl font-thin text-gray-600 mt-4">—</span>
        <div className="flex flex-col items-center">
          <span
            className="text-xs font-bold tracking-widest uppercase mb-1"
            style={{ color: ctx.awayColor }}
          >
            {ctx.awayTeam}
          </span>
          <span
            className="text-7xl font-black tabular-nums"
            style={{ color: ctx.awayColor }}
          >
            {scoreB}
          </span>
        </div>
      </div>
      <p
        className="text-3xl font-extrabold tracking-widest uppercase mb-2"
        style={{ color: outcomeColor }}
      >
        {outcomeLabel}
      </p>
      <p className="text-xs text-gray-600 uppercase tracking-widest mb-4">
        {ctx.competitionName}
      </p>

      {/* Compact event summary */}
      {matchEvents.length > 0 && (
        <div
          className="flex items-center gap-4 mb-5 px-4 py-2 rounded-xl"
          style={{ background: "#111" }}
        >
          {yellowEvents.length > 0 && (
            <span className="text-xs font-black text-yellow-400">
              🟨 ×{yellowEvents.length}
            </span>
          )}
          {redEvents.length > 0 && (
            <span className="text-xs font-black text-red-400">
              🟥 ×{redEvents.length}
            </span>
          )}
          {injuryEvents.length > 0 && (
            <span className="text-xs font-black text-blue-400">
              🚑 ×{injuryEvents.length}
            </span>
          )}
          {(redEvents.length > 0 || injuryEvents.length > 0) && (
            <span className="text-[10px] text-gray-500 font-bold">
              {t("playersUnavailableNext")}
            </span>
          )}
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="px-6 py-3 rounded-xl font-bold tracking-widest text-sm uppercase transition-all hover:scale-105 active:scale-95"
          style={{
            background: "#1a1a1a",
            color: "#aaa",
            border: "1px solid #333",
          }}
        >
          ← {t("fixtures")}
        </button>
        {hasNextMatch && (
          <button
            onClick={onNextMatch}
            className="px-6 py-3 rounded-xl font-bold tracking-widest text-sm uppercase transition-all hover:scale-105 active:scale-95"
            style={{ background: "#1D9E75", color: "#fff" }}
          >
            {t("nextMatch")} →
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Match Page ───────────────────────────────────────────────────────────────
function MatchPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const location = useLocation();
  const matchContext: MatchContext =
    (location.state as any)?.matchContext ?? DEFAULT_CONTEXT;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const scoreARef = useRef(0),
    scoreBRef = useRef(0);
  const [scoreA, setScoreA] = useState(0),
    [scoreB, setScoreB] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MATCH_DURATION);
  const [event, setEvent] = useState("");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [resultSaved, setResultSaved] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [nextFixtureContext, setNextFixtureContext] =
    useState<MatchContext | null>(null);

  // ── Match events (cards/injuries) ──
  const [matchEvents, setMatchEvents] = useState<MatchEvent[]>([]);
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const liveEventIdRef = useRef(0);
  const eventsScheduledRef = useRef(false); // ensure events fired once per match
  const displayedEventIdsRef = useRef(new Set<string>());

  const [goalCountdown, setGoalCountdown] = useState(-1);
  const [goalTeamName, setGoalTeamName] = useState("");
  const [goalTeamColor, setGoalTeamColor] = useState("");
  const pendingKickoffRef = useRef<"A" | "B" | null>(null);

  const diffScale = DIFFICULTY_SCALE[matchContext.difficulty] ?? 0.88;

  const initGame = useCallback(() => {
    const startingXI = matchContext.startingXI;
    const teamA = makeTeam(
      "A",
      matchContext.homeColor,
      matchContext.homeSecondary,
      matchContext.playerTeam === "home"
        ? matchContext.playerAvgSkills
        : { atk: 65, def: 65, mid: 65 },
      diffScale,
      matchContext.playerTeam === "home" ? startingXI : undefined,
    );
    const teamB = makeTeam(
      "B",
      matchContext.awayColor,
      matchContext.awaySecondary,
      matchContext.playerTeam === "away"
        ? matchContext.playerAvgSkills
        : { atk: 65, def: 65, mid: 65 },
      diffScale,
      matchContext.playerTeam === "away" ? startingXI : undefined,
    );
    const ball: Ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, owner: null };
    stateRef.current = {
      teamA,
      teamB,
      ball,
      flash: 0,
      flashMsg: "",
      flashColor: "white",
    };
    kickoff(teamA, teamB, ball, "A");
    scoreARef.current = 0;
    scoreBRef.current = 0;
    setScoreA(0);
    setScoreB(0);
    setTimeLeft(MATCH_DURATION);
    setGameOver(false);
    setResultSaved(false);
    setPaused(false);
    setEvent("");
    setCountdown(3);
    setGoalCountdown(-1);
    setMatchEvents([]);
    setLiveEvents([]);
    eventsScheduledRef.current = false;
    displayedEventIdsRef.current.clear();
  }, [matchContext, diffScale]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Kickoff countdown
  useEffect(() => {
    if (countdown < 0) return;
    if (countdown === 0) {
      const t = setTimeout(() => setCountdown(-1), 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 900);
    return () => clearTimeout(t);
  }, [countdown]);

  // Goal celebration countdown
  useEffect(() => {
    if (goalCountdown < 0) return;
    if (goalCountdown === 0) {
      const st = stateRef.current;
      if (st && pendingKickoffRef.current) {
        kickoff(st.teamA, st.teamB, st.ball, pendingKickoffRef.current);
        pendingKickoffRef.current = null;
        st.flash = 0;
      }
      const t = setTimeout(() => setGoalCountdown(-1), 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setGoalCountdown((c) => c - 1), 900);
    return () => clearTimeout(t);
  }, [goalCountdown]);

  const matchRunning = countdown < 0;
  const goalCelebrating = goalCountdown >= 0;

  // Match timer
  useEffect(() => {
    if (!matchRunning || paused || gameOver || goalCelebrating) return;
    if (timeLeft <= 0) {
      setGameOver(true);
      return;
    }
    const t = setInterval(
      () =>
        setTimeLeft((p) => {
          if (p <= 1) {
            setGameOver(true);
            return 0;
          }
          return p - 1;
        }),
      1000,
    );
    return () => clearInterval(t);
  }, [matchRunning, paused, gameOver, timeLeft, goalCelebrating]);

  // Generate events once at kickoff and display them at random match minutes.
  useEffect(() => {
    if (!matchRunning || paused || gameOver || eventsScheduledRef.current)
      return;
    eventsScheduledRef.current = true;
    const club = loadClub();
    const positioned = club.players.filter((p) => p.position !== null);
    if (positioned.length > 0) {
      setMatchEvents(generateMatchEvents(positioned));
    }
  }, [matchRunning, paused, gameOver]);

  useEffect(() => {
    if (!matchRunning || paused || gameOver) return;

    const elapsedMatchMinute =
      90 - Math.round((timeLeft / MATCH_DURATION) * 90);

    matchEvents.forEach((ev) => {
      const eventKey = `${ev.playerId}-${ev.type}-${ev.minute}`;
      if (
        ev.minute <= elapsedMatchMinute &&
        !displayedEventIdsRef.current.has(eventKey)
      ) {
        displayedEventIdsRef.current.add(eventKey);
        const liveId = ++liveEventIdRef.current;
        setLiveEvents((prev) => [
          ...prev,
          {
            id: liveId,
            type: ev.type,
            playerName: ev.playerName,
            minute: ev.minute,
          },
        ]);
        setTimeout(() => {
          setLiveEvents((prev) => prev.filter((e) => e.id !== liveId));
        }, 4000);
      }
    });
  }, [timeLeft, matchEvents, matchRunning, paused, gameOver]);

  // Save result and apply events
  useEffect(() => {
    if (!gameOver || resultSaved) return;

    const isHome = matchContext.playerTeam === "home";
    const playerScore = isHome ? scoreARef.current : scoreBRef.current;
    const oppScore = isHome ? scoreBRef.current : scoreARef.current;
    const outcome: MatchResult["outcome"] =
      playerScore > oppScore ? "win" : playerScore < oppScore ? "loss" : "draw";
    const result: MatchResult = {
      id: `${matchContext.matchId}_${Date.now()}`,
      date: new Date().toISOString(),
      homeTeam: matchContext.homeTeam,
      awayTeam: matchContext.awayTeam,
      homeScore: scoreARef.current,
      awayScore: scoreBRef.current,
      competition: matchContext.competitionName,
      playerTeam: matchContext.playerTeam,
      outcome,
    };
    saveResult(result);

    // Apply injuries/cards + tick down existing statuses
    let club = loadClub();
    club = tickPlayerStatuses(club);
    club = applyMatchEventsToClub(club, matchEvents);
    saveClub(club);

    if (matchContext.fixtureId) {
      const season = loadSeason(club.name);
      const updatedSeason = updateStandingsAfterMatch(
        season,
        matchContext.fixtureId,
        scoreARef.current,
        scoreBRef.current,
        club.name,
      );
      saveSeason(updatedSeason);
      const remaining = updatedSeason.fixtures.filter((f) => !f.played);
      if (remaining.length > 0 && !updatedSeason.seasonComplete) {
        const next = remaining[0];
        const colors = club.colors ?? {
          primary: "#1D9E75",
          secondary: "#ffffff",
        };
        const nextOppColor = next.opponentColor ?? "#888";
        const nextStartingXI = club.players
          .filter((p) => p.position !== null)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
        setNextFixtureContext({
          fixtureId: next.id,
          matchId: next.id,
          competitionId: next.competitionId,
          competitionName: next.competitionName,
          playerTeam: next.home ? "home" : "away",
          homeTeam: next.home ? club.name : next.opponent,
          awayTeam: next.home ? next.opponent : club.name,
          homeColor: next.home ? colors.primary : nextOppColor,
          homeSecondary: next.home ? colors.secondary : "#ffffff",
          awayColor: next.home ? nextOppColor : colors.primary,
          awaySecondary: next.home ? "#ffffff" : colors.secondary,
          playerAvgSkills: { atk: 65, def: 65, mid: 65 },
          difficulty: next.difficulty,
          startingXI: nextStartingXI,
        });
      }
    }
    setResultSaved(true);
  }, [gameOver, resultSaved, matchContext, matchEvents]);

  // Canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animId: number;

    const updatePlayers = (st: GameState) => {
      const all = [...st.teamA, ...st.teamB];
      const cA = getClosestToBall(st.teamA, st.ball),
        cB = getClosestToBall(st.teamB, st.ball);
      all.forEach((p) => {
        if (p.kickCooldown > 0) p.kickCooldown--;
        const mySquad = p.team === "A" ? st.teamA : st.teamB;
        const oppSquad = p.team === "A" ? st.teamB : st.teamA;
        const attackGoalX = p.team === "A" ? W : 0;
        const fwdDir = p.team === "A" ? 1 : -1;
        const weHaveBall = st.ball.owner && st.ball.owner.team === p.team;
        if (p.hasBall) {
          const distToGoal = Math.abs(p.x - attackGoalX);
          const pr = 65 - p.skills.mid / 4;
          const pressure = oppSquad.filter((o) => distance(o, p) < pr).length;
          if (distToGoal < 300 && p.kickCooldown === 0 && Math.random() < 0.1) {
            shoot(p, st.ball, setEvent);
            return;
          }
          const target = findPassTarget(p, mySquad, oppSquad);
          if (
            p.kickCooldown === 0 &&
            target &&
            (pressure > 0 || Math.random() < 0.04)
          ) {
            passBall(p, target, st.ball, setEvent);
            return;
          }
          moveToward(p, attackGoalX, H / 2, p.speed);
          st.ball.x = p.x + fwdDir * 10;
          st.ball.y = p.y;
          st.ball.vx = 0;
          st.ball.vy = 0;
        } else if (p.role === "GK") {
          const gy = Math.max(H / 2 - 50, Math.min(H / 2 + 50, st.ball.y));
          moveToward(p, p.homeX, gy, p.speed);
        } else if (p === (p.team === "A" ? cA : cB) && !weHaveBall) {
          moveToward(p, st.ball.x, st.ball.y, p.speed * 1.25);
        } else {
          const ts = (st.ball.x - W / 2) * 0.8;
          let tx: number, ty: number;
          if (weHaveBall) {
            if (p.role === "ATT") {
              const lead = 80 + p.skills.atk / 2;
              tx =
                p.team === "A"
                  ? Math.max(st.ball.x + lead, W * 0.7)
                  : Math.min(st.ball.x - lead, W * 0.3);
              ty = p.homeY + (st.ball.y - H / 2) * 0.6;
            } else if (p.role === "MID") {
              tx = p.homeX + ts + fwdDir * 100;
              ty = p.homeY + (st.ball.y - p.homeY) * 0.4;
            } else {
              tx = p.homeX + ts;
              ty = p.homeY;
            }
          } else {
            const dhx =
              p.team === "A"
                ? Math.min(st.ball.x - 50, p.homeX + ts)
                : Math.max(st.ball.x + 50, p.homeX + ts);
            tx = dhx;
            ty = p.homeY + (st.ball.y - p.homeY) * 0.2;
          }
          tx = Math.max(GX + 20, Math.min(W - GX - 20, tx));
          moveToward(p, tx, ty, p.speed * 0.95);
        }
        p.vx *= 0.72;
        p.vy *= 0.72;
        p.x += p.vx;
        p.y += p.vy;
      });
    };

    const updateBall = (st: GameState) => {
      if (st.ball.owner) return;
      st.ball.x += st.ball.vx;
      st.ball.y += st.ball.vy;
      st.ball.vx *= 0.99;
      st.ball.vy *= 0.99;
      if (st.ball.y < BR || st.ball.y > H - BR) st.ball.vy *= -0.7;
      const inGoal = st.ball.y > H / 2 - GW / 2 && st.ball.y < H / 2 + GW / 2;
      if ((st.ball.x < BR || st.ball.x > W - BR) && !inGoal) st.ball.vx *= -0.7;
      let best: Player | null = null,
        bd = Infinity;
      [...st.teamA, ...st.teamB].forEach((p) => {
        if (p.kickCooldown > 10) return;
        const dd = distance(p, st.ball),
          reach = 15 + p.skills.def / 15;
        if (dd < reach && dd < bd) {
          bd = dd;
          best = p;
        }
      });
      if (best) {
        st.ball.owner = best;
        (best as Player).hasBall = true;
        [...st.teamA, ...st.teamB].forEach((o) => {
          if (o !== best) o.hasBall = false;
        });
      }
    };

    const triggerGoalRef = {
      current: null as null | { team: "A" | "B"; serve: "A" | "B" },
    };

    const loop = () => {
      const st = stateRef.current;
      if (!st) {
        animId = requestAnimationFrame(loop);
        return;
      }

      if (triggerGoalRef.current) {
        const { team, serve } = triggerGoalRef.current;
        triggerGoalRef.current = null;
        pendingKickoffRef.current = serve;
        setGoalTeamName(
          team === "A" ? matchContext.homeTeam : matchContext.awayTeam,
        );
        setGoalTeamColor(
          team === "A" ? matchContext.homeColor : matchContext.awayColor,
        );
        setGoalCountdown(3);
      }

      const isGoalCelebrating =
        pendingKickoffRef.current !== null || goalCountdown >= 0;
      const isRunning =
        matchRunning && !paused && !gameOver && !isGoalCelebrating;

      if (isRunning) {
        for (let i = 0; i < speed; i++) {
          updatePlayers(st);
          updateBall(st);
          const gy = st.ball.y > H / 2 - GW / 2 && st.ball.y < H / 2 + GW / 2;
          if (st.ball.x < GX && gy && !triggerGoalRef.current) {
            scoreBRef.current++;
            setScoreB(scoreBRef.current);
            st.flash = 60;
            st.flashMsg = `GOAL! ${matchContext.awayTeam}`;
            st.flashColor = matchContext.awayColor;
            triggerGoalRef.current = { team: "B", serve: "A" };
          }
          if (st.ball.x > W - GX && gy && !triggerGoalRef.current) {
            scoreARef.current++;
            setScoreA(scoreARef.current);
            st.flash = 60;
            st.flashMsg = `GOAL! ${matchContext.homeTeam}`;
            st.flashColor = matchContext.homeColor;
            triggerGoalRef.current = { team: "A", serve: "B" };
          }
        }
        if (st.flash > 0) st.flash--;
      }

      drawPitch(ctx);
      [...st.teamA, ...st.teamB].forEach((p) => drawPlayer(ctx, p));
      drawBall(ctx, st.ball);
      if (st.flash > 0 && !goalCelebrating) {
        ctx.fillStyle = `${st.flashColor}${Math.floor((st.flash / 60) * 255)
          .toString(16)
          .padStart(2, "0")}`;
        ctx.font = "bold 52px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(st.flashMsg, W / 2, H / 2 - 20);
        ctx.fillStyle = `rgba(255,255,255,${(st.flash / 60) * 0.8})`;
        ctx.font = "bold 80px sans-serif";
        ctx.fillText("⚽", W / 2, H / 2 + 50);
      }
      animId = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(animId);
  }, [matchRunning, paused, speed, gameOver, goalCountdown, matchContext]);

  const fmt = (s: number) =>
    `${Math.floor(s / 60)
      .toString()
      .padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  const pct = (timeLeft / MATCH_DURATION) * 100;
  const isPlayerHome = matchContext.playerTeam === "home";
  const playerScore = isPlayerHome ? scoreA : scoreB;
  const oppScore = isPlayerHome ? scoreB : scoreA;
  const isWinning = playerScore > oppScore;
  const isLosing = playerScore < oppScore;
  const handleNextMatch = () => {
    if (nextFixtureContext)
      navigate("/", { state: { matchContext: nextFixtureContext } });
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "#0a0a0a",
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
      }}
    >
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-8">
        <div className="w-full max-w-[800px] flex items-center justify-between mb-1">
          <button
            onClick={() => navigate("/matches")}
            className="text-xs font-black uppercase tracking-widest text-gray-600 hover:text-white transition-colors"
          >
            ← {t("fixtures")}
          </button>
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-600">
            {matchContext.competitionName}
          </span>
          <span
            className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full"
            style={{
              background: isWinning
                ? "#0f2a1a"
                : isLosing
                  ? "#2a0f0f"
                  : "#1a1a0a",
              color: isWinning ? "#34d399" : isLosing ? "#f87171" : "#fbbf24",
            }}
          >
            {!matchRunning
              ? t("ko")
              : gameOver
                ? t("ft")
                : isWinning
                  ? t("win")
                  : isLosing
                    ? t("loss")
                    : t("liveDraw")}
          </span>
        </div>

        <div className="flex items-center gap-8 w-full max-w-[800px]">
          <div className="flex items-center gap-3 flex-1">
            <div
              className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-black border-2"
              style={{
                background: matchContext.homeColor,
                color: matchContext.homeSecondary,
                borderColor: matchContext.homeSecondary,
              }}
            >
              {matchContext.homeTeam.slice(0, 2).toUpperCase()}
            </div>
            <span
              className="text-lg font-black tracking-widest uppercase"
              style={{ color: matchContext.homeColor }}
            >
              {matchContext.homeTeam}
            </span>
            <span
              className="text-4xl font-black tabular-nums ml-auto"
              style={{ color: matchContext.homeColor }}
            >
              {scoreA}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <div className="text-3xl font-black tabular-nums text-white tracking-tight">
              {fmt(timeLeft)}
            </div>
            <div
              className="w-24 h-1 rounded-full mt-1 overflow-hidden"
              style={{ background: "#333" }}
            >
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${pct}%`,
                  background: pct > 30 ? "#1D9E75" : "#D85A30",
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-3 flex-1 flex-row-reverse">
            <div
              className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-black border-2"
              style={{
                background: matchContext.awayColor,
                color: matchContext.awaySecondary,
                borderColor: matchContext.awaySecondary,
              }}
            >
              {matchContext.awayTeam.slice(0, 2).toUpperCase()}
            </div>
            <span
              className="text-lg font-black tracking-widest uppercase"
              style={{ color: matchContext.awayColor }}
            >
              {matchContext.awayTeam}
            </span>
            <span
              className="text-4xl font-black tabular-nums mr-auto"
              style={{ color: matchContext.awayColor }}
            >
              {scoreB}
            </span>
          </div>
        </div>

        <div className="h-6 flex items-center">
          <span
            className="text-sm font-bold tracking-widest uppercase"
            style={{
              color: "#ffe44a",
              textShadow: "0 0 10px rgba(255,228,74,0.5)",
            }}
          >
            {event}
          </span>
        </div>

        <div
          className="relative rounded-lg overflow-hidden"
          style={{
            boxShadow:
              "0 0 40px rgba(0,0,0,0.8), 0 0 80px rgba(29,158,117,0.1)",
          }}
        >
          {countdown >= 0 && (
            <CountdownOverlay
              homeTeam={matchContext.homeTeam}
              awayTeam={matchContext.awayTeam}
              homeColor={matchContext.homeColor}
              awayColor={matchContext.awayColor}
              homeSecondary={matchContext.homeSecondary}
              awaySecondary={matchContext.awaySecondary}
              count={countdown}
            />
          )}
          {goalCelebrating && (
            <GoalOverlay
              teamName={goalTeamName}
              teamColor={goalTeamColor}
              count={goalCountdown}
            />
          )}
          {gameOver && (
            <ResultOverlay
              scoreA={scoreA}
              scoreB={scoreB}
              ctx={matchContext}
              onBack={() => navigate("/matches")}
              onNextMatch={handleNextMatch}
              hasNextMatch={!!nextFixtureContext}
              matchEvents={matchEvents}
            />
          )}
          {/* Live event banners */}
          <LiveEventBanner events={liveEvents} />
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        {/* Post-match events list (shown below canvas after game over) */}
        {gameOver && <MatchEventsPanel events={matchEvents} />}

        <div className="flex items-center gap-5">
          <button
            onClick={() => setPaused((p) => !p)}
            disabled={gameOver || !matchRunning || goalCelebrating}
            className="flex items-center gap-2 px-5 py-2 rounded font-bold tracking-widest text-sm uppercase transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
            style={{
              background: "#222",
              color: "white",
              border: "1px solid #444",
            }}
          >
            {paused ? `▶ ${t("resume")}` : `⏸ ${t("pause")}`}
          </button>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold tracking-widest uppercase text-gray-400">
              {t("speed")}
            </span>
            <input
              type="range"
              min="1"
              max="5"
              value={speed}
              onChange={(e) => setSpeed(+e.target.value)}
              className="w-24 accent-green-500"
            />
            <span className="text-sm font-black text-white w-6">{speed}×</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return <MatchPage />;
}
