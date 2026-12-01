// ─── Shared Types ────────────────────────────────────────────────────────────

export type Role = "GK" | "DEF" | "MID" | "ATT";
export type Page = "market" | "club" | "match";
export type FormationKey = "4-3-3" | "4-4-2" | "4-2-3-1" | "3-5-2" | "5-3-2";

export interface Skills {
  atk: number;
  def: number;
  mid: number;
}
export interface PlayerStatus {
  injured?: boolean;
  injuryGamesLeft?: number;
  yellowCards?: number; // resets after suspension served
  suspended?: boolean;
  suspensionGamesLeft?: number;
}

export interface MarketPlayer {
  id: string;
  name: string;
  role: Role;
  nationality: string;
  age: number;
  skills: Skills;
  price: number;
}

export interface ClubPlayer extends MarketPlayer {
  position: number | null;
  status?: PlayerStatus;
}

export interface TeamColors {
  primary: string;
  secondary: string;
}

export interface ClubState {
  name: string;
  budget: number;
  players: ClubPlayer[];
  formation: FormationKey;
  colors: TeamColors;
}

// ─── Match Result Types ───────────────────────────────────────────────────────

export interface MatchResult {
  id: string;
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  competition: string;
  playerTeam: "home" | "away";
  outcome: "win" | "loss" | "draw";
}

// ─── Season Types ─────────────────────────────────────────────────────────────

export type CompetitionId = "league" | "supercup" | "cup" | "continental";

export interface StandingRow {
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
  isPlayer?: boolean;
}

export interface SeasonFixture {
  id: string;
  competitionId: CompetitionId;
  competitionName: string;
  matchday: string;
  date: string;
  venue: string;
  opponent: string;
  opponentFlag: string;
  opponentColor: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Elite";
  home: boolean;
  played: boolean;
  result?: { homeScore: number; awayScore: number };
}

export interface SeasonState {
  year: number;
  fixtures: SeasonFixture[];
  standings: Record<CompetitionId, StandingRow[]>;
  seasonComplete: boolean;
  trophies: {
    competitionId: CompetitionId;
    competitionName: string;
    year: number;
  }[];
}

// ─── Match Events (injuries/cards) ───────────────────────────────────────────

export interface MatchEvent {
  type: "yellow" | "red" | "injury";
  playerId: string;
  playerName: string;
  minute: number;
}

// ─── Formation Definitions ────────────────────────────────────────────────────

export interface FormationSlot {
  role: Role;
  label: string;
}

export const FORMATIONS: Record<FormationKey, FormationSlot[]> = {
  "4-3-3": [
    { role: "GK", label: "GK" },
    { role: "DEF", label: "LB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "RB" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CAM" },
    { role: "ATT", label: "LW" },
    { role: "ATT", label: "ST" },
    { role: "ATT", label: "RW" },
  ],
  "4-4-2": [
    { role: "GK", label: "GK" },
    { role: "DEF", label: "LB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "RB" },
    { role: "MID", label: "LM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "RM" },
    { role: "ATT", label: "ST" },
    { role: "ATT", label: "ST" },
  ],
  "4-2-3-1": [
    { role: "GK", label: "GK" },
    { role: "DEF", label: "LB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "RB" },
    { role: "MID", label: "DM" },
    { role: "MID", label: "DM" },
    { role: "MID", label: "LM" },
    { role: "MID", label: "CAM" },
    { role: "MID", label: "RM" },
    { role: "ATT", label: "ST" },
  ],
  "3-5-2": [
    { role: "GK", label: "GK" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "MID", label: "LWB" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "RWB" },
    { role: "ATT", label: "ST" },
    { role: "ATT", label: "ST" },
  ],
  "5-3-2": [
    { role: "GK", label: "GK" },
    { role: "DEF", label: "LWB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "CB" },
    { role: "DEF", label: "RWB" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "MID", label: "CM" },
    { role: "ATT", label: "ST" },
    { role: "ATT", label: "ST" },
  ],
};

export const FORMATION_POSITIONS: Record<
  FormationKey,
  { x: number; y: number }[]
> = {
  "4-3-3": [
    { x: 8, y: 50 },
    { x: 25, y: 15 },
    { x: 25, y: 37 },
    { x: 25, y: 63 },
    { x: 25, y: 85 },
    { x: 50, y: 20 },
    { x: 50, y: 50 },
    { x: 50, y: 80 },
    { x: 75, y: 15 },
    { x: 75, y: 50 },
    { x: 75, y: 85 },
  ],
  "4-4-2": [
    { x: 8, y: 50 },
    { x: 25, y: 15 },
    { x: 25, y: 37 },
    { x: 25, y: 63 },
    { x: 25, y: 85 },
    { x: 50, y: 10 },
    { x: 50, y: 35 },
    { x: 50, y: 65 },
    { x: 50, y: 90 },
    { x: 78, y: 33 },
    { x: 78, y: 67 },
  ],
  "4-2-3-1": [
    { x: 8, y: 50 },
    { x: 22, y: 15 },
    { x: 22, y: 37 },
    { x: 22, y: 63 },
    { x: 22, y: 85 },
    { x: 42, y: 33 },
    { x: 42, y: 67 },
    { x: 60, y: 15 },
    { x: 60, y: 50 },
    { x: 60, y: 85 },
    { x: 80, y: 50 },
  ],
  "3-5-2": [
    { x: 8, y: 50 },
    { x: 25, y: 25 },
    { x: 25, y: 50 },
    { x: 25, y: 75 },
    { x: 50, y: 10 },
    { x: 50, y: 30 },
    { x: 50, y: 50 },
    { x: 50, y: 70 },
    { x: 50, y: 90 },
    { x: 78, y: 33 },
    { x: 78, y: 67 },
  ],
  "5-3-2": [
    { x: 8, y: 50 },
    { x: 25, y: 10 },
    { x: 25, y: 28 },
    { x: 25, y: 50 },
    { x: 25, y: 72 },
    { x: 25, y: 90 },
    { x: 52, y: 25 },
    { x: 52, y: 50 },
    { x: 52, y: 75 },
    { x: 78, y: 33 },
    { x: 78, y: 67 },
  ],
};

export const FORMATION_SLOTS = FORMATIONS["4-3-3"];

// ─── Competition Config ───────────────────────────────────────────────────────

export interface CompetitionConfig {
  id: CompetitionId;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  accentColor: string;
  format: string;
  prize: number;
  teams: number;
  description: string;
  totalMatchdays: number;
}

export const COMPETITION_CONFIG: Record<CompetitionId, CompetitionConfig> = {
  league: {
    id: "league",
    name: "Premier Division",
    shortName: "PD",
    icon: "🏆",
    color: "#c9a84c",
    accentColor: "#1a1a0a",
    format: "Round Robin · 18 teams · 10 matchdays",
    prize: 12_000_000,
    teams: 18,
    description:
      "The top flight of domestic football. Compete across matchdays against the best clubs in the country.",
    totalMatchdays: 10,
  },
  supercup: {
    id: "supercup",
    name: "National Super Cup",
    shortName: "SC",
    icon: "🥇",
    color: "#e8c14a",
    accentColor: "#1a1200",
    format: "Knockout · 2 legs",
    prize: 3_500_000,
    teams: 2,
    description:
      "A prestige clash between the top sides. One-off knockout format.",
    totalMatchdays: 2,
  },
  cup: {
    id: "cup",
    name: "Domestic Cup",
    shortName: "DC",
    icon: "🏅",
    color: "#e05c5c",
    accentColor: "#1a0505",
    format: "Knockout · 32 teams",
    prize: 5_000_000,
    teams: 32,
    description: "The oldest cup competition. Any team can win it.",
    totalMatchdays: 4,
  },
  continental: {
    id: "continental",
    name: "Continental League",
    shortName: "CL",
    icon: "⭐",
    color: "#5b8df7",
    accentColor: "#05091a",
    format: "Group + Knockouts · 32 teams",
    prize: 20_000_000,
    teams: 32,
    description:
      "The pinnacle of club football. Face elite sides across the continent.",
    totalMatchdays: 6,
  },
};

// ─── Team Color Presets ───────────────────────────────────────────────────────

export const COLOR_PRESETS: {
  name: string;
  primary: string;
  secondary: string;
}[] = [
  { name: "Forest", primary: "#1D9E75", secondary: "#ffffff" },
  { name: "Blaze", primary: "#D85A30", secondary: "#ffffff" },
  { name: "Royal", primary: "#1a3fb5", secondary: "#f5c518" },
  { name: "Crimson", primary: "#c8102e", secondary: "#ffffff" },
  { name: "Midnight", primary: "#1c1c5e", secondary: "#a8c7f0" },
  { name: "Gold", primary: "#c9a84c", secondary: "#1a1a1a" },
  { name: "Violet", primary: "#7b2d8b", secondary: "#ffffff" },
  { name: "Slate", primary: "#334155", secondary: "#94a3b8" },
];

export const DEFAULT_COLORS: TeamColors = {
  primary: "#1D9E75",
  secondary: "#ffffff",
};

// ─── Opponent Pool ────────────────────────────────────────────────────────────

export const OPPONENT_POOL = [
  { name: "Atlético Rei", flag: "🇪🇸", color: "#c8102e" },
  { name: "FC Novara", flag: "🇮🇹", color: "#1a3fb5" },
  { name: "Sporting Oeste", flag: "🇵🇹", color: "#2e7d32" },
  { name: "Bayern Stern", flag: "🇩🇪", color: "#D85A30" },
  { name: "Branco CF", flag: "🇧🇷", color: "#c9a84c" },
  { name: "Olymp. Roma", flag: "🇮🇹", color: "#7b2d8b" },
  { name: "Dynamo Praga", flag: "🇨🇿", color: "#334155" },
  { name: "Real Varza", flag: "🇪🇸", color: "#c9a84c" },
  { name: "CS Monteira", flag: "🇵🇹", color: "#3b82f6" },
  { name: "Estrela Norte", flag: "🇧🇷", color: "#f59e0b" },
  { name: "Galeria FC", flag: "🇫🇷", color: "#1D9E75" },
  { name: "Red Krakow", flag: "🇵🇱", color: "#c8102e" },
];

const VENUES = [
  "Home Stadium",
  "Estádio da Luz",
  "San Siro",
  "Anfield",
  "Signal Iduna",
  "Estádio do Dragão",
  "Metropolitano",
  "Allianz Arena",
];

// ─── Season Generator ─────────────────────────────────────────────────────────

function buildInitialStandings(
  clubName: string,
): Record<CompetitionId, StandingRow[]> {
  const leagueTeams = [
    clubName,
    ...OPPONENT_POOL.slice(0, 7).map((o) => o.name),
  ];
  const continentalTeams = [
    clubName,
    ...OPPONENT_POOL.slice(0, 3).map((o) => o.name),
  ];

  const makeRows = (teams: string[], playerName: string): StandingRow[] =>
    teams.map((name) => ({
      name,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      pts: 0,
      isPlayer: name === playerName,
    }));

  return {
    league: makeRows(leagueTeams, clubName),
    supercup: makeRows([clubName, OPPONENT_POOL[0].name], clubName),
    cup: makeRows(
      [clubName, ...OPPONENT_POOL.slice(0, 3).map((o) => o.name)],
      clubName,
    ),
    continental: makeRows(continentalTeams, clubName),
  };
}

function generateSeasonFixtures(
  clubName: string,
  year: number,
): SeasonFixture[] {
  const schedule: {
    comp: CompetitionId;
    diff: "Easy" | "Medium" | "Hard" | "Elite";
    matchday: string;
    opponentIndex: number;
  }[] = [
    {
      comp: "league",
      diff: "Medium",
      matchday: "Matchday 1",
      opponentIndex: 0,
    },
    {
      comp: "supercup",
      diff: "Hard",
      matchday: "Super Cup · Final 1st Leg",
      opponentIndex: 0,
    },
    {
      comp: "continental",
      diff: "Elite",
      matchday: "Group Stage · MD 1",
      opponentIndex: 1,
    },
    { comp: "league", diff: "Easy", matchday: "Matchday 2", opponentIndex: 2 },
    { comp: "cup", diff: "Medium", matchday: "Round of 32", opponentIndex: 3 },
    { comp: "league", diff: "Hard", matchday: "Matchday 3", opponentIndex: 4 },
    {
      comp: "continental",
      diff: "Hard",
      matchday: "Group Stage · MD 2",
      opponentIndex: 5,
    },
    { comp: "league", diff: "Easy", matchday: "Matchday 4", opponentIndex: 6 },
    {
      comp: "supercup",
      diff: "Hard",
      matchday: "Super Cup · Final 2nd Leg",
      opponentIndex: 0,
    },
    { comp: "cup", diff: "Elite", matchday: "Round of 16", opponentIndex: 7 },
    {
      comp: "league",
      diff: "Medium",
      matchday: "Matchday 5",
      opponentIndex: 8,
    },
    {
      comp: "continental",
      diff: "Elite",
      matchday: "Group Stage · MD 3",
      opponentIndex: 9,
    },
    { comp: "league", diff: "Hard", matchday: "Matchday 6", opponentIndex: 1 },
    { comp: "cup", diff: "Hard", matchday: "Quarter-Finals", opponentIndex: 2 },
    {
      comp: "continental",
      diff: "Hard",
      matchday: "Group Stage · MD 4",
      opponentIndex: 3,
    },
    {
      comp: "league",
      diff: "Medium",
      matchday: "Matchday 7",
      opponentIndex: 4,
    },
    {
      comp: "continental",
      diff: "Elite",
      matchday: "Group Stage · MD 5",
      opponentIndex: 5,
    },
    { comp: "league", diff: "Easy", matchday: "Matchday 8", opponentIndex: 6 },
    { comp: "cup", diff: "Elite", matchday: "Semi-Finals", opponentIndex: 7 },
    {
      comp: "continental",
      diff: "Elite",
      matchday: "Group Stage · MD 6",
      opponentIndex: 8,
    },
    { comp: "league", diff: "Hard", matchday: "Matchday 9", opponentIndex: 9 },
    { comp: "cup", diff: "Elite", matchday: "Final", opponentIndex: 0 },
    {
      comp: "league",
      diff: "Elite",
      matchday: "Matchday 10",
      opponentIndex: 2,
    },
    {
      comp: "continental",
      diff: "Elite",
      matchday: "Knockout · Quarter-Final",
      opponentIndex: 1,
    },
  ];

  const baseDate = new Date(year, 7, 1);

  return schedule.map((s, i) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i * 7 + Math.floor(Math.random() * 3));
    const opp = OPPONENT_POOL[s.opponentIndex % OPPONENT_POOL.length];
    const home = i % 2 === 0;
    return {
      id: `season_${year}_fixture_${i}`,
      competitionId: s.comp,
      competitionName: COMPETITION_CONFIG[s.comp].name,
      matchday: s.matchday,
      date: d.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      venue: home ? "Home Stadium" : VENUES[i % VENUES.length],
      opponent: opp.name,
      opponentFlag: opp.flag,
      opponentColor: opp.color,
      difficulty: s.diff,
      home,
      played: false,
    };
  });
}

export function generateNewSeason(
  clubName: string,
  year?: number,
): SeasonState {
  const seasonYear = year ?? new Date().getFullYear();
  return {
    year: seasonYear,
    fixtures: generateSeasonFixtures(clubName, seasonYear),
    standings: buildInitialStandings(clubName),
    seasonComplete: false,
    trophies: [],
  };
}

// ─── AI match simulator ───────────────────────────────────────────────────────

function simScore(): [number, number] {
  const goalRng = () => {
    const r = Math.random();
    if (r < 0.22) return 0;
    if (r < 0.48) return 1;
    if (r < 0.72) return 2;
    if (r < 0.88) return 3;
    if (r < 0.96) return 4;
    return 5;
  };
  return [goalRng(), goalRng()];
}

function applyResult(
  row: StandingRow,
  scored: number,
  conceded: number,
): StandingRow {
  const won = scored > conceded ? 1 : 0;
  const drawn = scored === conceded ? 1 : 0;
  const lost = scored < conceded ? 1 : 0;
  return {
    ...row,
    played: row.played + 1,
    won: row.won + won,
    drawn: row.drawn + drawn,
    lost: row.lost + lost,
    gf: row.gf + scored,
    ga: row.ga + conceded,
    pts: row.pts + (won ? 3 : drawn ? 1 : 0),
  };
}

function sortRows(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    return b.gf - b.ga - (a.gf - a.ga);
  });
}

// ─── Season result updater ────────────────────────────────────────────────────

export function updateStandingsAfterMatch(
  season: SeasonState,
  fixtureId: string,
  homeScore: number,
  awayScore: number,
  clubName: string,
): SeasonState {
  const fixture = season.fixtures.find((f) => f.id === fixtureId);
  if (!fixture) return season;

  const compId = fixture.competitionId;
  const standings = { ...season.standings };

  let rows: StandingRow[] = [...(standings[compId] ?? [])];

  const playerIsHome = fixture.home;
  const playerScore = playerIsHome ? homeScore : awayScore;
  const oppScore = playerIsHome ? awayScore : homeScore;

  rows = rows.map((r) => {
    if (r.isPlayer) return applyResult(r, playerScore, oppScore);
    if (r.name === fixture.opponent)
      return applyResult(r, oppScore, playerScore);
    return r;
  });

  const bystanders = rows.filter(
    (r) => !r.isPlayer && r.name !== fixture.opponent,
  );

  for (let i = 0; i + 1 < bystanders.length; i += 2) {
    const [gs, ga] = simScore();
    const nameA = bystanders[i].name;
    const nameB = bystanders[i + 1].name;
    rows = rows.map((r) => {
      if (r.name === nameA) return applyResult(r, gs, ga);
      if (r.name === nameB) return applyResult(r, ga, gs);
      return r;
    });
  }

  standings[compId] = sortRows(rows);

  const fixtures = season.fixtures.map((f) =>
    f.id !== fixtureId
      ? f
      : { ...f, played: true, result: { homeScore, awayScore } },
  );

  const allPlayed = fixtures.every((f) => f.played);
  const trophies = season.trophies ? [...season.trophies] : [];

  if (allPlayed) {
    const compIds: CompetitionId[] = [
      "league",
      "supercup",
      "cup",
      "continental",
    ];
    compIds.forEach((cid) => {
      const sorted = sortRows(standings[cid] ?? []);
      const winner = sorted[0];
      if (winner?.isPlayer && !trophies.find((t) => t.competitionId === cid)) {
        trophies.push({
          competitionId: cid,
          competitionName: COMPETITION_CONFIG[cid].name,
          year: season.year,
        });
      }
    });
  }

  return {
    ...season,
    fixtures,
    standings,
    seasonComplete: allPlayed,
    trophies,
  };
}

export const MINIMUM_SQUAD_SIZE = 18;
export const SEASON_SALARY_RATE = 0.30;

export function getSeasonSalary(club: ClubState): number {
  return club.players.reduce(
    (total, player) =>
      total + Math.round(calcPrice(player.skills, player.role) * SEASON_SALARY_RATE),
    0,
  );
}

export function getNewSeasonBlockReason(club: ClubState): string | null {
  if (club.players.length < MINIMUM_SQUAD_SIZE) {
    return `You need at least ${MINIMUM_SQUAD_SIZE} players to start the next season.`;
  }

  const salary = getSeasonSalary(club);
  if (club.budget < salary) {
    return `You need ${formatMoney(salary - club.budget)} more to pay the season salary. Sell players before continuing.`;
  }

  return null;
}

// ─── Injury & Card System ─────────────────────────────────────────────────────

/**
 * Returns true if a player is unavailable (injured or suspended).
 */
export function isPlayerUnavailable(player: ClubPlayer): boolean {
  const s = player.status;
  if (!s) return false;
  if (s.injured && (s.injuryGamesLeft ?? 0) > 0) return true;
  if (s.suspended && (s.suspensionGamesLeft ?? 0) > 0) return true;
  return false;
}

/**
 * Returns a short reason string or null if available.
 */
export function unavailableReason(player: ClubPlayer): string | null {
  const s = player.status;
  if (!s) return null;
  if (s.injured && (s.injuryGamesLeft ?? 0) > 0)
    return `Injured (${s.injuryGamesLeft}g)`;
  if (s.suspended && (s.suspensionGamesLeft ?? 0) > 0)
    return `Suspended (${s.suspensionGamesLeft}g)`;
  return null;
}

/**
 * Validates if a squad is ready to play.
 * Returns null if ready, or an error message string.
 */
export function squadReadinessError(club: ClubState): string | null {
  const formation = club.formation ?? "4-3-3";
  const slots = FORMATIONS[formation];
  const positionedPlayers = club.players.filter((p) => p.position !== null);

  // Must have exactly 11 players positioned
  const positionedCount = positionedPlayers.length;
  if (positionedCount < slots.length) {
    return `Only ${positionedCount}/${slots.length} players are positioned in your formation. Go to Club to set your lineup.`;
  }

  // Check for unavailable players in the starting XI
  for (const player of positionedPlayers) {
    if (isPlayerUnavailable(player)) {
      const reason = unavailableReason(player);
      return `${player.name} is ${reason} but is in your starting XI. Remove them in the Club screen before playing.`;
    }
  }

  return null;
}

/**
 * Apply post-match events (injuries, cards) to the club roster.
 * Returns the updated club state.
 */
export function applyMatchEventsToClub(
  club: ClubState,
  events: MatchEvent[],
): ClubState {
  const updatedPlayers = club.players.map((player) => {
    const playerEvents = events.filter((e) => e.playerId === player.id);
    if (playerEvents.length === 0) return player;

    let status: PlayerStatus = { ...(player.status ?? {}) };

    for (const ev of playerEvents) {
      if (ev.type === "injury") {
        const gamesOut = Math.floor(Math.random() * 3) + 1; // 1–3 games
        status.injured = true;
        status.injuryGamesLeft = gamesOut;
      } else if (ev.type === "red") {
        status.suspended = true;
        status.suspensionGamesLeft = 1;
        status.yellowCards = 0; // reset after red
      } else if (ev.type === "yellow") {
        const current = status.yellowCards ?? 0;
        const newCount = current + 1;
        if (newCount >= 2) {
          // 2 yellows = 1 game suspension
          status.suspended = true;
          status.suspensionGamesLeft = 1;
          status.yellowCards = 0;
        } else {
          status.yellowCards = newCount;
          status.suspended = false;
        }
      }
    }

    return { ...player, status };
  });

  return { ...club, players: updatedPlayers };
}

/**
 * Tick down injury/suspension counters by 1 game for all players.
 * Call this after each match is completed.
 */
export function tickPlayerStatuses(club: ClubState): ClubState {
  const updatedPlayers = club.players.map((player) => {
    const s = player.status;
    if (!s) return player;

    let updated = { ...s };

    if (updated.injured && (updated.injuryGamesLeft ?? 0) > 0) {
      updated.injuryGamesLeft = (updated.injuryGamesLeft ?? 1) - 1;
      if (updated.injuryGamesLeft <= 0) {
        updated.injured = false;
        updated.injuryGamesLeft = 0;
      }
    }

    if (updated.suspended && (updated.suspensionGamesLeft ?? 0) > 0) {
      updated.suspensionGamesLeft = (updated.suspensionGamesLeft ?? 1) - 1;
      if (updated.suspensionGamesLeft <= 0) {
        updated.suspended = false;
        updated.suspensionGamesLeft = 0;
      }
    }

    return { ...player, status: updated };
  });

  return { ...club, players: updatedPlayers };
}

/**
 * Generate random match events (injuries, yellows, reds) for positioned players.
 * Probabilities per player per match:
 *   Injury: ~8%
 *   Yellow: ~18%
 *   Red:    ~3%
 */
export function generateMatchEvents(players: ClubPlayer[]): MatchEvent[] {
  const positioned = players.filter((p) => p.position !== null);
  const events: MatchEvent[] = [];
  const MATCH_DURATION_MINUTES = 90;

  positioned.forEach((player) => {
    const rand = Math.random();
    if (rand < 0.03) {
      // Red card
      events.push({
        type: "red",
        playerId: player.id,
        playerName: player.name,
        minute: Math.floor(Math.random() * 85) + 5,
      });
    } else if (rand < 0.21) {
      // Yellow card (18% after excluding red 3%)
      events.push({
        type: "yellow",
        playerId: player.id,
        playerName: player.name,
        minute: Math.floor(Math.random() * 85) + 5,
      });
    } else if (rand < 0.29) {
      // Injury (~8%)
      events.push({
        type: "injury",
        playerId: player.id,
        playerName: player.name,
        minute: Math.floor(Math.random() * MATCH_DURATION_MINUTES) + 1,
      });
    }
  });

  return events;
}

// ─── Player Name Generator ────────────────────────────────────────────────────

const firstNames = [
  "Luca",
  "Mateo",
  "Carlos",
  "André",
  "Diogo",
  "Sandro",
  "Rui",
  "Tiago",
  "Fabio",
  "Marco",
  "Diego",
  "Ivan",
  "Alexei",
  "Omar",
  "Yusuf",
  "Kwame",
  "Emre",
  "Nils",
  "Søren",
  "João",
  "Felipe",
  "Rodrigo",
  "Gabriel",
  "Pedro",
  "Thiago",
  "Lucas",
  "Bruno",
  "Rafael",
  "Héctor",
  "Sergio",
];

const lastNames = [
  "Silva",
  "Santos",
  "Ferreira",
  "Oliveira",
  "Costa",
  "Pereira",
  "Rodrigues",
  "Alves",
  "Martins",
  "Carvalho",
  "Mendes",
  "Sousa",
  "Fernandes",
  "Gomes",
  "Lopes",
  "Marques",
  "Cruz",
  "Ramos",
  "Moreira",
  "Nunes",
  "Reis",
  "Dias",
  "Teixeira",
  "Correia",
  "Pinto",
  "Ribeiro",
  "Vieira",
  "Monteiro",
  "Cardoso",
  "Rocha",
];

const nationalities = [
  "🇧🇷 Brazil",
  "🇵🇹 Portugal",
  "🇪🇸 Spain",
  "🇫🇷 France",
  "🇩🇪 Germany",
  "🇮🇹 Italy",
  "🇳🇱 Netherlands",
  "🇦🇷 Argentina",
  "🇺🇾 Uruguay",
  "🇸🇳 Senegal",
  "🇬🇭 Ghana",
  "🇳🇬 Nigeria",
  "🇷🇸 Serbia",
  "🇭🇷 Croatia",
  "🇹🇷 Turkey",
];

function rng(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateSkills(role: Role): Skills {
  const base = () => rng(42, 68);
  const good = () => rng(70, 88);
  const elite = () => rng(85, 99);
  const tier = Math.random();

  if (role === "GK")
    return {
      atk: rng(20, 40),
      def: tier < 0.2 ? elite() : good(),
      mid: rng(30, 50),
    };
  if (role === "DEF")
    return { atk: base(), def: tier < 0.2 ? elite() : good(), mid: base() };
  if (role === "MID")
    return {
      atk: tier < 0.3 ? good() : base(),
      def: tier < 0.3 ? good() : base(),
      mid: tier < 0.2 ? elite() : good(),
    };
  return { atk: tier < 0.2 ? elite() : good(), def: rng(20, 50), mid: base() };
}

export function calcPrice(skills: Skills, role: Role): number {
  const avg = (skills.atk + skills.def + skills.mid) / 3;
  const roleMultiplier: Record<Role, number> = {
    GK: 0.8,
    DEF: 1.0,
    MID: 1.3,
    ATT: 1.5,
  };
  const base = Math.pow(avg / 50, 3) * 5_000_000;
  return Math.round((base * roleMultiplier[role]) / 100_000) * 100_000;
}

let _uid = 0;
export function generateMarketPlayer(): MarketPlayer {
  const role = pick<Role>(["GK", "DEF", "DEF", "MID", "MID", "ATT", "ATT"]);
  const skills = generateSkills(role);
  return {
    id: `mp_${Date.now()}_${_uid++}`,
    name: `${pick(firstNames)} ${pick(lastNames)}`,
    role,
    nationality: pick(nationalities),
    age: rng(17, 34),
    skills,
    price: calcPrice(skills, role),
  };
}

export function generateMarket(count = 18): MarketPlayer[] {
  return Array.from({ length: count }, generateMarketPlayer);
}

// ─── localStorage helpers ─────────────────────────────────────────────────────

const CLUB_KEY = "soccersim_club_v2";
const MARKET_KEY = "soccersim_market_v1";
const MARKET_TS_KEY = "soccersim_market_ts_v1";
const RESULTS_KEY = "soccersim_results_v1";
const SEASON_KEY = "soccersim_season_v1";
const MARKET_TTL = 1000 * 60 * 5;

export function loadClub(): ClubState {
  try {
    const raw = localStorage.getItem(CLUB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClubState;
      if (!parsed.formation) parsed.formation = "4-3-3";
      if (!parsed.colors) parsed.colors = { ...DEFAULT_COLORS };
      return parsed;
    }
  } catch {}
  return {
    name: "My Club",
    budget: 100_000_000,
    players: [],
    formation: "4-3-3",
    colors: { ...DEFAULT_COLORS },
  };
}

export function saveClub(club: ClubState) {
  localStorage.setItem(CLUB_KEY, JSON.stringify(club));
}

export function loadMarket(): MarketPlayer[] {
  try {
    const ts = localStorage.getItem(MARKET_TS_KEY);
    const raw = localStorage.getItem(MARKET_KEY);
    if (ts && raw && Date.now() - Number(ts) < MARKET_TTL)
      return JSON.parse(raw) as MarketPlayer[];
  } catch {}
  return refreshMarket();
}

export function refreshMarket(): MarketPlayer[] {
  const players = generateMarket(18);
  localStorage.setItem(MARKET_KEY, JSON.stringify(players));
  localStorage.setItem(MARKET_TS_KEY, String(Date.now()));
  return players;
}

export function loadResults(): MatchResult[] {
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    if (raw) return JSON.parse(raw) as MatchResult[];
  } catch {}
  return [];
}

export function saveResult(result: MatchResult) {
  const results = loadResults();
  results.unshift(result);
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results.slice(0, 100)));
}

export function loadSeason(clubName: string): SeasonState {
  try {
    const raw = localStorage.getItem(SEASON_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeasonState;
      if (parsed.fixtures && parsed.standings) return parsed;
    }
  } catch {}
  const newSeason = generateNewSeason(clubName);
  saveSeason(newSeason);
  return newSeason;
}

export function saveSeason(season: SeasonState) {
  localStorage.setItem(SEASON_KEY, JSON.stringify(season));
}

export function startNewSeason(clubName: string): SeasonState {
  const current = loadSeason(clubName);
  const newSeason = generateNewSeason(clubName, current.year + 1);
  saveSeason(newSeason);
  return newSeason;
}

export function formatMoney(n: number): string {
  if (n >= 1_000_000) return `€${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `€${(n / 1_000).toFixed(0)}K`;
  return `€${n}`;
}

export function overallRating(skills: Skills): number {
  return Math.round((skills.atk + skills.def + skills.mid) / 3);
}

export const ROLE_COLOR: Record<Role, string> = {
  GK: "#f59e0b",
  DEF: "#3b82f6",
  MID: "#10b981",
  ATT: "#ef4444",
};

export const ROLE_LABEL: Record<Role, string> = {
  GK: "GK",
  DEF: "DEF",
  MID: "MID",
  ATT: "ATT",
};
