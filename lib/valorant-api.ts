export interface Account {
  puuid: string;
  gameName: string;
  tagLine: string;
  accountLevel: number;
  lastUpdate: string;
  card: {
    small: string;
    large: string;
    wide: string;
    id: string;
  } | null;
}

export interface MMRData {
  currenttierpatched: string;
  currenttier: number;
  ranking_in_tier: number;
  mmr_change_to_last_game: number;
  elo: number;
  games_needed_for_rating: number;
  images: {
    small: string;
    large: string;
    triangle_down: string;
    triangle_up: string;
  } | null;
  highest_rank: {
    tier: number;
    patched_tier: string;
    season: string;
  } | null;
  by_season: Record<
    string,
    | {
      wins: number;
      number_of_games: number;
      final_rank: number;
      final_rank_patched: string;
      act_rank_wins: { tier: number; patched_tier: string }[];
      old: boolean;
      error?: never;
    }
    | { error: string }
  > | null;
}

export interface MatchPlayer {
  puuid: string;
  name: string;
  tag: string;
  team: "Red" | "Blue";
  level: number;
  character: string;
  currenttier: number;
  currenttier_patched: string;
  party_id: string;
  session_playtime: {
    minutes: number;
    seconds: number;
    milliseconds: number;
  };
  ability_casts: {
    x_cast: number;
    e_cast: number;
    q_cast: number;
    c_cast: number;
  };
  assets: {
    card: {
      small: string;
      large: string;
      wide: string;
    };
    agent: {
      small: string;
      bust: string;
      full: string;
      killfeed: string;
    };
  };
  stats: {
    score: number;
    kills: number;
    deaths: number;
    assists: number;
    bodyshots: number;
    headshots: number;
    legshots: number;
  };
  economy: {
    spent: {
      overall: number;
      average: number;
    };
    loadout_value: {
      overall: number;
      average: number;
    };
  };
  damage_made: number;
  damage_received: number;
}

export interface RoundKillEvent {
  kill_time_in_round: number;
  kill_time_in_match: number;
  killer_puuid: string;
  killer_display_name: string;
  killer_team: string;
  victim_puuid: string;
  victim_display_name: string;
  victim_team: string;
  damage_weapon_id: string;
  damage_weapon_name: string;
  damage_weapon_assets: {
    display_icon: string;
    killfeed_icon: string;
  };
  secondary_fire_mode: boolean;
  assistants: { assistant_puuid: string; assistant_display_name: string; assistant_team: string }[];
}

export interface RoundPlayerStats {
  ability_casts: {
    x_casts: number | null;
    e_casts: number | null;
    q_casts: number | null;
    c_casts: number | null;
  };
  player_puuid: string;
  player_display_name: string;
  player_team: string;
  damage_events: {
    receiver_puuid: string;
    receiver_display_name: string;
    receiver_team: string;
    bodyshots: number;
    headshots: number;
    legshots: number;
    damage: number;
  }[];
  damage: number;
  headshots: number;
  bodyshots: number;
  legshots: number;
  kill_events: RoundKillEvent[];
  kills: number;
  score: number;
  economy: {
    loadout_value: number;
    remaining: number;
    spent: number;
    weapon: {
      id: string;
      name: string;
      assets: {
        display_icon: string;
        killfeed_icon: string;
      };
    };
    armor: {
      id: string | null;
      name: string | null;
      assets: {
        display_icon: string | null;
      };
    };
  };
  was_afk: boolean;
  was_penalized: boolean;
  stayed_in_spawn: boolean;
}

export interface MatchRound {
  winning_team: string;
  end_type: string;
  bomb_planted: boolean;
  bomb_defused: boolean;
  player_stats: RoundPlayerStats[];
}

export interface MatchTeam {
  has_won: boolean;
  rounds_won: number;
  rounds_lost: number;
}

export interface Match {
  is_available: boolean;
  metadata: {
    map: string;
    game_version: string;
    game_length: number;
    game_start: number;
    game_start_patched: string;
    rounds_played: number;
    mode: string;
    mode_id: string;
    queue: string;
    season_id: string;
    platform: string;
    matchid: string;
    region: string;
    cluster: string;
  };
  players: {
    all_players: MatchPlayer[];
    red: MatchPlayer[];
    blue: MatchPlayer[];
  };
  teams: {
    red: MatchTeam;
    blue: MatchTeam;
  };
  rounds?: MatchRound[];
}

export interface Agent {
  uuid: string;
  displayName: string;
  displayIcon: string;
  fullPortrait: string;
  killfeedPortrait: string;
  role: {
    uuid: string;
    displayName: string;
    displayIcon: string;
  };
}

const API_TOKEN = process.env.NEXT_PUBLIC_HENRIK_API_TOKEN || "";

function getHeaders() {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (API_TOKEN) {
    headers["Authorization"] = API_TOKEN;
  }
  return headers;
}

export async function fetchPlayerAccount(
  gameName: string,
  tagLine: string,
  region: string = "na"
): Promise<Account | null> {
  try {
    const response = await fetch(
      `https://api.henrikdev.xyz/valorant/v1/account/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
      { headers: getHeaders() }
    );
    if (!response.ok) return null;
    const json = await response.json();
    const data = json.data;
    if (!data) return null;

    return {
      puuid: data.puuid,
      gameName: data.name,
      tagLine: data.tag,
      accountLevel: data.account_level,
      lastUpdate: data.last_update || "",
      card: data.card || null,
    };
  } catch (error) {
    console.error("Error fetching player account:", error);
    return null;
  }
}

export async function fetchPlayerMMR(
  name: string,
  tag: string,
  region: string = "na"
): Promise<MMRData | null> {
  try {
    const response = await fetch(
      `https://api.henrikdev.xyz/valorant/v2/mmr/${region}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`,
      { headers: getHeaders() }
    );
    if (!response.ok) return null;
    const json = await response.json();
    const data = json.data;
    if (!data || !data.current_data) return null;

    return {
      currenttierpatched: data.current_data.currenttierpatched || "Unranked",
      currenttier: data.current_data.currenttier || 0,
      ranking_in_tier: data.current_data.ranking_in_tier || 0,
      mmr_change_to_last_game: data.current_data.mmr_change_to_last_game || 0,
      elo: data.current_data.elo || 0,
      games_needed_for_rating: data.current_data.games_needed_for_rating || 0,
      images: data.current_data.images || null,
      highest_rank: data.highest_rank
        ? {
          tier: data.highest_rank.tier,
          patched_tier: data.highest_rank.patched_tier || "Unranked",
          season: data.highest_rank.season || "",
        }
        : null,
      by_season: data.by_season || null,
    };
  } catch (error) {
    console.error("Error fetching player MMR:", error);
    return null;
  }
}

export async function fetchMatchHistory(
  name: string,
  tag: string,
  region: string = "na",
  size: number = 10
): Promise<Match[]> {
  try {
    const response = await fetch(
      `https://api.henrikdev.xyz/valorant/v3/matches/${region}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}?size=${size}`,
      { headers: getHeaders() }
    );
    if (!response.ok) return [];
    const json = await response.json();
    const data = json.data;
    if (!Array.isArray(data)) return [];

    return data.filter((m: Match) => m.is_available);
  } catch (error) {
    console.error("Error fetching match history:", error);
    return [];
  }
}

export async function fetchAgents(): Promise<Agent[]> {
  try {
    const response = await fetch(
      "https://valorant-api.com/v1/agents?isPlayableCharacter=true"
    );
    if (!response.ok) return [];
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error("Error fetching agents:", error);
    return [];
  }
}

export function findPlayerInMatch(
  match: Match,
  playerPuuid: string
): MatchPlayer | null {
  if (!match.players?.all_players) return null;
  return (
    match.players.all_players.find((p) => p.puuid === playerPuuid) || null
  );
}

export function calculatePlayerStats(matches: Match[], playerPuuid: string) {
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let totalHeadshots = 0;
  let totalBodyshots = 0;
  let totalLegshots = 0;
  let totalDamageMade = 0;
  let totalDamageReceived = 0;
  let totalScore = 0;
  let totalRoundsPlayed = 0;
  let totalEconomySpent = 0;
  let wins = 0;
  let losses = 0;
  const agentStats: Record<
    string,
    {
      picks: number;
      wins: number;
      kills: number;
      deaths: number;
      assists: number;
      agentIcon: string;
    }
  > = {};

  const perMatchData: {
    map: string;
    mode: string;
    date: number;
    kills: number;
    deaths: number;
    assists: number;
    acs: number;
    headshotPct: number;
    damageMade: number;
    damageReceived: number;
    isWin: boolean;
    agent: string;
    agentIcon: string;
    score: string;
    duration: number;
    economySpent: number;
    abilityCasts: { x: number; e: number; q: number; c: number };
  }[] = [];

  matches.forEach((match) => {
    const player = findPlayerInMatch(match, playerPuuid);
    if (!player) return;

    totalKills += player.stats.kills;
    totalDeaths += player.stats.deaths;
    totalAssists += player.stats.assists;
    totalHeadshots += player.stats.headshots;
    totalBodyshots += player.stats.bodyshots;
    totalLegshots += player.stats.legshots;
    totalDamageMade += player.damage_made;
    totalDamageReceived += player.damage_received;
    totalScore += player.stats.score;
    totalRoundsPlayed += match.metadata.rounds_played;
    totalEconomySpent += player.economy?.spent?.overall || 0;

    const teamKey = player.team.toLowerCase() as "red" | "blue";
    const team = match.teams?.[teamKey];
    const isWin = team?.has_won ?? false;
    if (team) {
      if (team.has_won) wins++;
      else losses++;
    }

    const agent = player.character;
    if (!agentStats[agent]) {
      agentStats[agent] = {
        picks: 0,
        wins: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
        agentIcon: player.assets?.agent?.small || "",
      };
    }
    agentStats[agent].picks++;
    agentStats[agent].kills += player.stats.kills;
    agentStats[agent].deaths += player.stats.deaths;
    agentStats[agent].assists += player.stats.assists;
    if (team?.has_won) agentStats[agent].wins++;

    const playerTotalShots =
      player.stats.headshots + player.stats.bodyshots + player.stats.legshots;

    const blueScore = match.teams?.blue?.rounds_won ?? 0;
    const redScore = match.teams?.red?.rounds_won ?? 0;

    perMatchData.push({
      map: match.metadata.map,
      mode: match.metadata.mode,
      date: match.metadata.game_start,
      kills: player.stats.kills,
      deaths: player.stats.deaths,
      assists: player.stats.assists,
      acs:
        match.metadata.rounds_played > 0
          ? Math.round(player.stats.score / match.metadata.rounds_played)
          : 0,
      headshotPct:
        playerTotalShots > 0
          ? Math.round((player.stats.headshots / playerTotalShots) * 100)
          : 0,
      damageMade: player.damage_made,
      damageReceived: player.damage_received,
      isWin,
      agent,
      agentIcon: player.assets?.agent?.small || "",
      score:
        player.team === "Blue"
          ? `${blueScore} - ${redScore}`
          : `${redScore} - ${blueScore}`,
      duration: match.metadata.game_length,
      economySpent: player.economy?.spent?.overall || 0,
      abilityCasts: {
        x: player.ability_casts?.x_cast || 0,
        e: player.ability_casts?.e_cast || 0,
        q: player.ability_casts?.q_cast || 0,
        c: player.ability_casts?.c_cast || 0,
      },
    });
  });

  const totalMatches = wins + losses;
  const totalShots = totalHeadshots + totalBodyshots + totalLegshots;
  const headshotPercentage =
    totalShots > 0 ? ((totalHeadshots / totalShots) * 100).toFixed(1) : "0.0";
  const avgACS =
    totalRoundsPlayed > 0
      ? Math.round(totalScore / totalRoundsPlayed)
      : 0;
  const avgDamagePerRound =
    totalRoundsPlayed > 0
      ? Math.round(totalDamageMade / totalRoundsPlayed)
      : 0;

  return {
    kills: totalKills,
    deaths: totalDeaths,
    assists: totalAssists,
    kda:
      totalDeaths > 0
        ? ((totalKills + totalAssists) / totalDeaths).toFixed(2)
        : (totalKills + totalAssists).toFixed(2),
    headshots: totalHeadshots,
    bodyshots: totalBodyshots,
    legshots: totalLegshots,
    headshotPercentage,
    wins,
    losses,
    winRate:
      totalMatches > 0 ? ((wins / totalMatches) * 100).toFixed(1) : "0.0",
    mostPlayedAgent: Object.entries(agentStats).sort(
      ([, a], [, b]) => b.picks - a.picks
    )[0]?.[0],
    agentStats,
    totalDamageMade,
    totalDamageReceived,
    avgACS,
    avgDamagePerRound,
    totalScore,
    totalRoundsPlayed,
    totalEconomySpent,
    perMatchData,
  };
}

export const rankTiers: Record<string, { color: string; number: number }> = {
  "Iron 1": { color: "#6B5C4C", number: 1 },
  "Iron 2": { color: "#6B5C4C", number: 2 },
  "Iron 3": { color: "#6B5C4C", number: 3 },
  "Bronze 1": { color: "#A67D4E", number: 4 },
  "Bronze 2": { color: "#A67D4E", number: 5 },
  "Bronze 3": { color: "#A67D4E", number: 6 },
  "Silver 1": { color: "#C0C0C0", number: 7 },
  "Silver 2": { color: "#C0C0C0", number: 8 },
  "Silver 3": { color: "#C0C0C0", number: 9 },
  "Gold 1": { color: "#FFD700", number: 10 },
  "Gold 2": { color: "#FFD700", number: 11 },
  "Gold 3": { color: "#FFD700", number: 12 },
  "Platinum 1": { color: "#00D9FF", number: 13 },
  "Platinum 2": { color: "#00D9FF", number: 14 },
  "Platinum 3": { color: "#00D9FF", number: 15 },
  "Diamond 1": { color: "#CE5EFF", number: 16 },
  "Diamond 2": { color: "#CE5EFF", number: 17 },
  "Diamond 3": { color: "#CE5EFF", number: 18 },
  "Ascendant 1": { color: "#1ABC9C", number: 19 },
  "Ascendant 2": { color: "#1ABC9C", number: 20 },
  "Ascendant 3": { color: "#1ABC9C", number: 21 },
  "Immortal 1": { color: "#EB0029", number: 22 },
  "Immortal 2": { color: "#EB0029", number: 23 },
  "Immortal 3": { color: "#EB0029", number: 24 },
  Radiant: { color: "#FFD700", number: 25 },
};
