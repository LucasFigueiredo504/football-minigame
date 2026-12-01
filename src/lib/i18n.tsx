import { createContext, useContext, useState, type ReactNode } from "react";

export type Language = "en" | "pt" | "es";

const translations = {
  en: {
    market: "Market", club: "Club", matches: "Matches", budget: "Budget",
    language: "Language", transferMarket: "Transfer Market", refresh: "Refresh",
    playersAvailable: "players available", price: "Price", owned: "Owned", buy: "Buy",
    notEnoughBudget: "Not enough budget!", signed: "signed!", marketRefilled: "Market refreshed!",
    all: "All", sortBy: "Sort", ovr: "OVR", age: "Age",
    players: "players", positioned: "positioned", avgOvr: "Avg OVR", colors: "Colors",
    formation: "Formation", lineupIssue: "Lineup Issue", squadEmpty: "Squad Empty",
    goToMarket: "Go to Market", removeFromFormation: "Remove from Formation",
    squad: "Squad", clickToSelect: "Click to select · drag to position",
    pickPlayer: "Pick a player to assign", available: "Available",
    unavailable: "Unavailable", sell: "Sell", selected: "Selected",
    onlyGK: "Only GKs can play here!", onlyGoal: "GKs can only play in goal!",
    fixtures: "Fixtures", season: "Season", remaining: "remaining", played: "played",
    recentResults: "Recent Results", fixSquad: "Fix Squad First", playMatch: "Play Match",
    home: "Home", away: "Away", allMatchesPlayed: "All matches played this season!",
    noFixtures: "No remaining fixtures in this competition", playersUnavailable: "Players Unavailable",
    squadIssue: "Squad Issue", fix: "Fix", seasonComplete: "Season Complete",
    trophy: "trophy", trophies: "trophies", won: "Won", winner: "Winner",
    noData: "No data", finalTable: "Final League Table", startSeason: "Start New Season",
    carriesOver: "All squad and budget data carries over to the new season",
    fullTime: "Full Time", playersUnavailableNext: "Players unavailable next game",
    nextMatch: "Next Match", victory: "Victory!", defeat: "Defeat", draw: "It's a Draw!",
    matchReport: "Match Report", yellowCard: "Yellow Card", redCard: "Red Card", injury: "Injury",
    injured: "Injured", resume: "Resume", pause: "Pause", speed: "Speed",
    salary: "Season salary", minimumSquad: "minimum", keepPlayers: "Keep at least",
    needSalary: "more is needed to pay the season salary. Sell players before continuing.",
    needPlayers: "You need at least 18 players to start the next season.",
    goToClub: "Go to Club",
    nextMatchAvailable: "Only the match of the day can be played",
    easy: "Easy", medium: "Medium", hard: "Hard", elite: "Elite",
    table: "Table", standing: "Position", playedShort: "P", wonShort: "W",
    drawnShort: "D", lostShort: "L", goalsDiff: "GD", points: "Pts",
    teams: "Teams", prize: "Prize", winner: "Winner", noData: "No data",
    finalLeagueTable: "Final League Table", trophiesWon: "trophy/trophies won",
    startNewSeason: "Start New Season", carriesOver: "Squad and budget carry over",
    squadIssue: "Squad Issue", fix: "Fix", unavailablePlayers: "Players unavailable",
    recentResults: "Recent Results", matchOfTheDay: "Match of the day",
    stats: "Stats", matchReport: "Match Report", victory: "Victory!",
    draw: "Draw", defeat: "Defeat", fixtures: "Fixtures",
    ko: "KO", ft: "FT", win: "WIN", loss: "LOSS", liveDraw: "DRAW",
    score: "Score", year: "Season",
    cancel: "Cancel", apply: "Apply", primary: "Primary", secondary: "Secondary",
    teamColors: "Team Colors", kitPreview: "Kit Preview", presets: "Presets",
    rename: "Click to rename", lineupIssue: "Lineup Issue", squadLineupHint: "in your starting XI",
    removeBeforeFixtures: "Remove them before heading to Fixtures",
    formationHint: "Select a player", clickSlotPlayer: "Click a slot or player",
    squadHint: "Click to select · drag to position", sell: "Sell",
    goal: "GOAL!", resuming: "Resuming…", starting: "Starting",
    fullTime: "Full Time", nextMatch: "Next Match",
    oneMoreYellow: "1 more yellow = suspended!",
    standings: "Standings", history: "Match history", nextMatches: "Next matches",
  },
  pt: {
    market: "Mercado", club: "Clube", matches: "Jogos", budget: "Orçamento",
    language: "Idioma", transferMarket: "Mercado de Transferências", refresh: "Atualizar",
    playersAvailable: "jogadores disponíveis", price: "Preço", owned: "Adquirido", buy: "Comprar",
    notEnoughBudget: "Orçamento insuficiente!", signed: "contratado!", marketRefilled: "Mercado atualizado!",
    all: "Todos", sortBy: "Ordenar", ovr: "Geral", age: "Idade",
    players: "jogadores", positioned: "posicionados", avgOvr: "Geral médio", colors: "Cores",
    formation: "Formação", lineupIssue: "Problema na escalação", squadEmpty: "Elenco vazio",
    goToMarket: "Ir ao Mercado", removeFromFormation: "Remover da formação",
    squad: "Elenco", clickToSelect: "Clique para selecionar · arraste para posicionar",
    pickPlayer: "Escolha um jogador para posicionar", available: "Disponível",
    unavailable: "Indisponível", sell: "Vender", selected: "Selecionado",
    onlyGK: "Só goleiros podem jogar aqui!", onlyGoal: "Goleiros só podem atuar no gol!",
    fixtures: "Partidas", season: "Temporada", remaining: "restantes", played: "jogadas",
    recentResults: "Resultados recentes", fixSquad: "Corrigir elenco", playMatch: "Jogar partida",
    home: "Casa", away: "Fora", allMatchesPlayed: "Todas as partidas desta temporada foram jogadas!",
    noFixtures: "Não há partidas restantes nesta competição", playersUnavailable: "Jogadores indisponíveis",
    squadIssue: "Problema no elenco", fix: "Corrigir", seasonComplete: "Temporada concluída",
    trophy: "troféu", trophies: "troféus", won: "Conquistou", winner: "Campeão",
    noData: "Sem dados", finalTable: "Tabela final da liga", startSeason: "Começar nova temporada",
    carriesOver: "Todos os jogadores e dados do orçamento passam para a nova temporada",
    fullTime: "Fim de jogo", playersUnavailableNext: "Jogadores indisponíveis na próxima partida",
    nextMatch: "Próxima partida", victory: "Vitória!", defeat: "Derrota", draw: "Empate!",
    matchReport: "Relatório da partida", yellowCard: "Cartão amarelo", redCard: "Cartão vermelho", injury: "Lesão",
    injured: "Lesionado", resume: "Continuar", pause: "Pausar", speed: "Velocidade",
    salary: "Salário da temporada", minimumSquad: "mínimo", keepPlayers: "Mantenha pelo menos",
    needSalary: "a mais são necessários para pagar o salário da temporada. Venda jogadores antes de continuar.",
    needPlayers: "Você precisa de pelo menos 18 jogadores para começar a próxima temporada.",
    goToClub: "Ir ao Clube",
    nextMatchAvailable: "Só pode ser jogada a partida do dia",
    easy: "Fácil", medium: "Médio", hard: "Difícil", elite: "Elite",
    table: "Tabela", standing: "Posição", playedShort: "J", wonShort: "V",
    drawnShort: "E", lostShort: "D", goalsDiff: "SG", points: "Pts",
    teams: "Equipes", prize: "Prêmio", winner: "Campeão", noData: "Sem dados",
    finalLeagueTable: "Tabela final da liga", trophiesWon: "troféu(s) conquistado(s)",
    startNewSeason: "Começar nova temporada", carriesOver: "Elenco e orçamento são mantidos",
    squadIssue: "Problema no elenco", fix: "Corrigir", unavailablePlayers: "Jogadores indisponíveis",
    recentResults: "Resultados recentes", matchOfTheDay: "Partida do dia",
    stats: "Estatísticas", matchReport: "Relatório da partida", victory: "Vitória!",
    draw: "Empate", defeat: "Derrota", fixtures: "Partidas",
    ko: "INÍCIO", ft: "FIM", win: "VITÓRIA", loss: "DERROTA", liveDraw: "EMPATE",
    score: "Placar", year: "Temporada",
    cancel: "Cancelar", apply: "Aplicar", primary: "Principal", secondary: "Secundária",
    teamColors: "Cores do time", kitPreview: "Prévia do uniforme", presets: "Predefinições",
    rename: "Clique para renomear", lineupIssue: "Problema na escalação", squadLineupHint: "no seu time titular",
    removeBeforeFixtures: "Remova-os antes de ir para as Partidas",
    formationHint: "Selecione um jogador", clickSlotPlayer: "Clique em uma vaga ou jogador",
    squadHint: "Clique para selecionar · arraste para posicionar", sell: "Vender",
    goal: "GOL!", resuming: "Retomando…", starting: "Começando",
    fullTime: "Fim de jogo", nextMatch: "Próxima partida",
    oneMoreYellow: "Mais 1 cartão amarelo = suspensão!",
    standings: "Classificação", history: "Histórico", nextMatches: "Próximas partidas",
  },
  es: {
    market: "Mercado", club: "Club", matches: "Partidos", budget: "Presupuesto",
    language: "Idioma", transferMarket: "Mercado de fichajes", refresh: "Actualizar",
    playersAvailable: "jugadores disponibles", price: "Precio", owned: "Adquirido", buy: "Comprar",
    notEnoughBudget: "¡Presupuesto insuficiente!", signed: "¡fichado!", marketRefilled: "¡Mercado actualizado!",
    all: "Todos", sortBy: "Ordenar", ovr: "General", age: "Edad",
    players: "jugadores", positioned: "posicionados", avgOvr: "General promedio", colors: "Colores",
    formation: "Formación", lineupIssue: "Problema en la alineación", squadEmpty: "Plantilla vacía",
    goToMarket: "Ir al mercado", removeFromFormation: "Eliminar de la formación",
    squad: "Plantilla", clickToSelect: "Haz clic para seleccionar · arrastra para posicionar",
    pickPlayer: "Elige un jugador para asignarlo", available: "Disponible",
    unavailable: "No disponible", sell: "Vender", selected: "Seleccionado",
    onlyGK: "¡Solo los porteros pueden jugar aquí!", onlyGoal: "¡Los porteros solo pueden jugar en la portería!",
    fixtures: "Calendario", season: "Temporada", remaining: "restantes", played: "jugados",
    recentResults: "Resultados recientes", fixSquad: "Corregir plantilla", playMatch: "Jugar partido",
    home: "Casa", away: "Fuera", allMatchesPlayed: "¡Todos los partidos de esta temporada han sido jugados!",
    noFixtures: "No quedan partidos en esta competición", playersUnavailable: "Jugadores no disponibles",
    squadIssue: "Problema en la plantilla", fix: "Corregir", seasonComplete: "Temporada completada",
    trophy: "trofeo", trophies: "trofeos", won: "Ganó", winner: "Ganador",
    noData: "Sin datos", finalTable: "Tabla final de la liga", startSeason: "Iniciar nueva temporada",
    carriesOver: "Todos los datos de la plantilla y el presupuesto pasan a la nueva temporada",
    fullTime: "Finalizado", playersUnavailableNext: "Jugadores no disponibles para el próximo partido",
    nextMatch: "Siguiente partido", victory: "¡Victoria!", defeat: "Derrota", draw: "¡Empate!",
    matchReport: "Informe del partido", yellowCard: "Tarjeta amarilla", redCard: "Tarjeta roja", injury: "Lesión",
    injured: "Lesionado", resume: "Reanudar", pause: "Pausar", speed: "Velocidad",
    salary: "Salario de temporada", minimumSquad: "mínimo", keepPlayers: "Mantén al menos",
    needSalary: "más son necesarios para pagar el salario de la temporada. Vende jugadores antes de continuar.",
    needPlayers: "Necesitas al menos 18 jugadores para iniciar la próxima temporada.",
    goToClub: "Ir al Club",
    nextMatchAvailable: "Solo se puede jugar el partido del día",
    easy: "Fácil", medium: "Medio", hard: "Difícil", elite: "Élite",
    table: "Tabla", standing: "Posición", playedShort: "J", wonShort: "G",
    drawnShort: "E", lostShort: "P", goalsDiff: "DG", points: "Pts",
    teams: "Equipos", prize: "Premio", winner: "Ganador", noData: "Sin datos",
    finalLeagueTable: "Tabla final de la liga", trophiesWon: "trofeo(s) ganado(s)",
    startNewSeason: "Iniciar nueva temporada", carriesOver: "Se mantienen plantilla y presupuesto",
    squadIssue: "Problema en la plantilla", fix: "Corregir", unavailablePlayers: "Jugadores no disponibles",
    recentResults: "Resultados recientes", matchOfTheDay: "Partido del día",
    stats: "Estadísticas", matchReport: "Informe del partido", victory: "¡Victoria!",
    draw: "Empate", defeat: "Derrota", fixtures: "Calendario",
    ko: "INICIO", ft: "FINAL", win: "VICTORIA", loss: "DERROTA", liveDraw: "EMPATE",
    score: "Marcador", year: "Temporada",
    cancel: "Cancelar", apply: "Aplicar", primary: "Principal", secondary: "Secundaria",
    teamColors: "Colores del equipo", kitPreview: "Vista previa", presets: "Preajustes",
    rename: "Haz clic para renombrar", lineupIssue: "Problema en la alineación", squadLineupHint: "en tu XI titular",
    removeBeforeFixtures: "Elimínalos antes de ir al calendario",
    formationHint: "Selecciona un jugador", clickSlotPlayer: "Haz clic en una posición o jugador",
    squadHint: "Haz clic para seleccionar · arrastra para posicionar", sell: "Vender",
    goal: "¡GOL!", resuming: "Reanudando…", starting: "Iniciando",
    fullTime: "Finalizado", nextMatch: "Siguiente partido",
    oneMoreYellow: "1 tarjeta amarilla más = suspensión",
    standings: "Clasificación", history: "Historial", nextMatches: "Próximos partidos",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("football-language");
    return saved === "pt" || saved === "es" || saved === "en" ? saved : "en";
  });

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    localStorage.setItem("football-language", next);
  };

  const t = (key: TranslationKey) => translations[language][key] ?? translations.en[key];

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}
