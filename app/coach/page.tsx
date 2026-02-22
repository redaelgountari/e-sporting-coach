"use client";

import { useEffect, useState, useRef, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  fetchPlayerAccount,
  fetchPlayerMMR,
  fetchMatchHistory,
  findPlayerInMatch,
  type Account,
  type MMRData,
  type Match,
} from "@/lib/valorant-api";
import {
  ArrowLeft,
  Send,
  Trash2,
  Crosshair,
  Loader2,
} from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function formatMatchSummary(match: Match, puuid: string): string {
  const player = findPlayerInMatch(match, puuid);
  if (!player) return "Match data unavailable";

  const teamKey = player.team.toLowerCase() as "red" | "blue";
  const team = match.teams?.[teamKey];
  const isWin = team?.has_won ?? false;
  const totalShots =
    player.stats.headshots + player.stats.bodyshots + player.stats.legshots;
  const hsPct = totalShots > 0
    ? Math.round((player.stats.headshots / totalShots) * 100)
    : 0;
  const acs = match.metadata.rounds_played > 0
    ? Math.round(player.stats.score / match.metadata.rounds_played)
    : 0;
  const adr = match.metadata.rounds_played > 0
    ? Math.round(player.damage_made / match.metadata.rounds_played)
    : 0;
  const blueW = match.teams?.blue?.rounds_won ?? 0;
  const redW = match.teams?.red?.rounds_won ?? 0;
  const score = player.team === "Blue" ? `${blueW}-${redW}` : `${redW}-${blueW}`;
  const avgSpend = player.economy?.spent?.average ?? 0;

  const overallLines = [
    `Match: ${isWin ? "Win" : "Loss"} on ${match.metadata.map} (${match.metadata.mode})`,
    `Score: ${score} | Agent: ${player.character}`,
    `KDA: ${player.stats.kills}/${player.stats.deaths}/${player.stats.assists}`,
    `ACS: ${acs} | ADR: ${adr} | HS%: ${hsPct}%`,
    `Damage dealt: ${player.damage_made} | Damage received: ${player.damage_received}`,
    `Avg economy spend/round: ${avgSpend}`,
    `Abilities used - C: ${player.ability_casts?.c_cast ?? 0}, Q: ${player.ability_casts?.q_cast ?? 0}, E: ${player.ability_casts?.e_cast ?? 0}, X: ${player.ability_casts?.x_cast ?? 0}`,
  ];

  // Round-by-round data
  if (match.rounds && match.rounds.length > 0) {
    overallLines.push("", "ROUND BY ROUND:");

    match.rounds.forEach((round, roundIdx) => {
      const playerTeam = player.team; // "Red" or "Blue"
      const roundWon = round.winning_team === playerTeam;

      // Find this player's stats in the round
      const playerRoundStats = round.player_stats?.find(
        (ps) => ps.player_puuid === puuid
      );

      // Kills made by this player
      const killNames: string[] = [];
      let killWeapon = "";
      if (playerRoundStats?.kill_events && playerRoundStats.kill_events.length > 0) {
        playerRoundStats.kill_events.forEach((ke) => {
          killNames.push(ke.victim_display_name);
          if (!killWeapon && ke.damage_weapon_name) {
            killWeapon = ke.damage_weapon_name;
          }
        });
      }

      // Find who killed this player (search all player_stats kill_events for victim_puuid === puuid)
      let killedBy = "none (survived)";
      let killedByWeapon = "";
      if (round.player_stats) {
        for (const ps of round.player_stats) {
          if (ps.player_puuid === puuid) continue;
          for (const ke of ps.kill_events || []) {
            if (ke.victim_puuid === puuid) {
              killedBy = ke.killer_display_name;
              killedByWeapon = ke.damage_weapon_name || "";
              break;
            }
          }
          if (killedBy !== "none (survived)") break;
        }
      }

      // Economy
      const weapon = playerRoundStats?.economy?.weapon?.name || "Unknown";
      const spent = playerRoundStats?.economy?.spent ?? 0;

      // Abilities used this round
      const abilityCasts = playerRoundStats?.ability_casts;
      const totalAbilities =
        (abilityCasts?.c_casts ?? 0) +
        (abilityCasts?.q_casts ?? 0) +
        (abilityCasts?.e_casts ?? 0) +
        (abilityCasts?.x_casts ?? 0);

      const killsStr = killNames.length > 0
        ? `Killed: ${killNames.join(", ")}${killWeapon ? ` (${killWeapon})` : ""}`
        : "Killed: none";

      const deathStr = killedBy !== "none (survived)"
        ? `Killed by: ${killedBy}${killedByWeapon ? ` (${killedByWeapon})` : ""}`
        : "Killed by: none (survived)";

      overallLines.push(
        `Round ${roundIdx + 1} — ${roundWon ? "WIN" : "LOSS"} (${round.end_type}) | ${killsStr} | ${deathStr} | Weapon: ${weapon} (${spent}cr) | Abilities: ${totalAbilities}`
      );
    });
  }

  return overallLines.join("\n");
}

function formatOverallSummary(matches: Match[], puuid: string, mmr: MMRData | null): string {
  if (matches.length === 0) return "No match data available.";

  let totalKills = 0, totalDeaths = 0, totalAssists = 0;
  let totalDmgDealt = 0, totalDmgReceived = 0;
  let totalHS = 0, totalBS = 0, totalLS = 0;
  let totalScore = 0, totalRounds = 0;
  let wins = 0;
  const agents: Record<string, { games: number; wins: number; kills: number; deaths: number }> = {};
  const maps: Record<string, { games: number; wins: number }> = {};
  const matchLines: string[] = [];

  matches.forEach((match, idx) => {
    const player = findPlayerInMatch(match, puuid);
    if (!player) return;

    const teamKey = player.team.toLowerCase() as "red" | "blue";
    const isWin = match.teams?.[teamKey]?.has_won ?? false;
    if (isWin) wins++;

    totalKills += player.stats.kills;
    totalDeaths += player.stats.deaths;
    totalAssists += player.stats.assists;
    totalDmgDealt += player.damage_made;
    totalDmgReceived += player.damage_received;
    totalHS += player.stats.headshots;
    totalBS += player.stats.bodyshots;
    totalLS += player.stats.legshots;
    totalScore += player.stats.score;
    totalRounds += match.metadata.rounds_played;

    // Agents
    if (!agents[player.character]) agents[player.character] = { games: 0, wins: 0, kills: 0, deaths: 0 };
    agents[player.character].games++;
    if (isWin) agents[player.character].wins++;
    agents[player.character].kills += player.stats.kills;
    agents[player.character].deaths += player.stats.deaths;

    // Maps
    const mapName = match.metadata.map;
    if (!maps[mapName]) maps[mapName] = { games: 0, wins: 0 };
    maps[mapName].games++;
    if (isWin) maps[mapName].wins++;

    const blueW = match.teams?.blue?.rounds_won ?? 0;
    const redW = match.teams?.red?.rounds_won ?? 0;
    const score = player.team === "Blue" ? `${blueW}-${redW}` : `${redW}-${blueW}`;
    const acs = match.metadata.rounds_played > 0 ? Math.round(player.stats.score / match.metadata.rounds_played) : 0;
    matchLines.push(
      `  ${idx + 1}. ${isWin ? "WIN" : "LOSS"} | ${mapName} (${match.metadata.mode}) | ${player.character} | ${score} | K/D/A: ${player.stats.kills}/${player.stats.deaths}/${player.stats.assists} | ACS: ${acs}`
    );
  });

  const totalShots = totalHS + totalBS + totalLS;
  const hsPct = totalShots > 0 ? Math.round((totalHS / totalShots) * 100) : 0;
  const avgACS = totalRounds > 0 ? Math.round(totalScore / totalRounds) : 0;
  const avgADR = totalRounds > 0 ? Math.round(totalDmgDealt / totalRounds) : 0;
  const kd = totalDeaths > 0 ? (totalKills / totalDeaths).toFixed(2) : totalKills.toString();
  const winRate = matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0;

  const agentLines = Object.entries(agents).map(([name, data]) => {
    const agentKD = data.deaths > 0 ? (data.kills / data.deaths).toFixed(2) : data.kills.toString();
    const agentWR = data.games > 0 ? Math.round((data.wins / data.games) * 100) : 0;
    return `  ${name}: ${data.games} game(s), ${agentWR}% WR, ${agentKD} K/D`;
  });

  const mapLines = Object.entries(maps).map(([name, data]) => {
    const mapWR = data.games > 0 ? Math.round((data.wins / data.games) * 100) : 0;
    return `  ${name}: ${data.games} game(s), ${mapWR}% WR`;
  });

  const lines = [
    `OVERALL PERFORMANCE (last ${matches.length} matches):`,
    `Rank: ${mmr?.currenttierpatched || "Unranked"} | ${mmr?.ranking_in_tier ?? 0} RR`,
    `Win Rate: ${winRate}% (${wins}W - ${matches.length - wins}L)`,
    `K/D: ${kd} | Total: ${totalKills}K / ${totalDeaths}D / ${totalAssists}A`,
    `Avg ACS: ${avgACS} | Avg ADR: ${avgADR} | HS%: ${hsPct}%`,
    `Total Damage Dealt: ${totalDmgDealt} | Received: ${totalDmgReceived}`,
    "",
    "AGENT BREAKDOWN:",
    ...agentLines,
    "",
    "MAP BREAKDOWN:",
    ...mapLines,
    "",
    "MATCH HISTORY:",
    ...matchLines,
  ];

  return lines.join("\n");
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      <div className="flex gap-1">
        <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
      <span className="text-xs text-muted-foreground ml-2">Coach is thinking...</span>
    </div>
  );
}

function MatchCard({
  match,
  puuid,
  isSelected,
  onClick,
}: {
  match: Match;
  puuid: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  const player = findPlayerInMatch(match, puuid);
  if (!player) return null;

  const teamKey = player.team.toLowerCase() as "red" | "blue";
  const team = match.teams?.[teamKey];
  const isWin = team?.has_won ?? false;
  const totalShots =
    player.stats.headshots + player.stats.bodyshots + player.stats.legshots;
  const hsPct = totalShots > 0
    ? Math.round((player.stats.headshots / totalShots) * 100)
    : 0;
  const blueW = match.teams?.blue?.rounds_won ?? 0;
  const redW = match.teams?.red?.rounds_won ?? 0;
  const score = player.team === "Blue" ? `${blueW}-${redW}` : `${redW}-${blueW}`;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg border transition-all ${
        isSelected
          ? "border-primary bg-primary/10 ring-1 ring-primary/30"
          : "border-border bg-card hover:bg-secondary/80 hover:border-muted-foreground/30"
      }`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        {player.assets?.agent?.small && (
          <img
            src={player.assets.agent.small}
            alt={player.character}
            className="w-8 h-8 rounded-full border border-border"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground truncate">
              {player.character}
            </span>
            <Badge
              variant={isWin ? "default" : "destructive"}
              className={`text-[10px] px-1.5 py-0 ${
                isWin
                  ? "bg-[var(--success)] text-[var(--success-foreground)]"
                  : ""
              }`}
            >
              {isWin ? "WIN" : "LOSS"}
            </Badge>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {match.metadata.map} - {score}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
        <span className="text-foreground font-medium">
          {player.stats.kills}/{player.stats.deaths}/{player.stats.assists}
        </span>
        <span>HS {hsPct}%</span>
        <span>{match.metadata.mode}</span>
      </div>
    </button>
  );
}

function CoachContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [account, setAccount] = useState<Account | null>(null);
  const [mmrData, setMMRData] = useState<MMRData | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [chatMode, setChatMode] = useState<"general" | "match">("general");
  const [selectedMatchIdx, setSelectedMatchIdx] = useState<number>(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const gameName = searchParams.get("gameName");
  const tagLine = searchParams.get("tagLine");
  const region = searchParams.get("region") || "eu";

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending, scrollToBottom]);

  useEffect(() => {
    if (!gameName || !tagLine) {
      router.push("/");
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const acc = await fetchPlayerAccount(gameName, tagLine, region);
        if (!acc) {
          setError("Player not found.");
          setLoading(false);
          return;
        }
        setAccount(acc);
        const [mmr, hist] = await Promise.all([
          fetchPlayerMMR(gameName, tagLine, region),
          fetchMatchHistory(gameName, tagLine, region, 5),
        ]);
        setMMRData(mmr);
        setMatches(hist);
      } catch {
        setError("Failed to load player data.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [gameName, tagLine, region, router]);

  const userId = account
    ? `${account.gameName}#${account.tagLine}`
    : "";

  const selectedMatch = matches[selectedMatchIdx] ?? null;

  const contextSummary =
    chatMode === "general"
      ? formatOverallSummary(matches, account?.puuid || "", mmrData)
      : selectedMatch && account
        ? formatMatchSummary(selectedMatch, account.puuid)
        : "";

  const sendMessage = async () => {
    const text = inputValue.trim();
    if (!text || isSending || !userId) return;

    setInputValue("");
    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          userId,
          matchSummary: contextSummary,
          chatMode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Error: ${data.error || "Something went wrong. Try again."}`,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.response },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Connection error. Please try again.",
        },
      ]);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const clearSession = async () => {
    if (!userId || isClearing) return;
    setIsClearing(true);
    try {
      await fetch(`/api/chat?userId=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      setMessages([]);
    } catch {
      // silently fail
    } finally {
      setIsClearing(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground text-sm">Loading player data...</p>
        </div>
      </main>
    );
  }

  if (error || !account) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">
            {error || "Error"}
          </h1>
          <Button
            onClick={() => router.push("/")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            Back to Home
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="border-b border-border bg-card/80 backdrop-blur-sm shrink-0">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              onClick={() => {
                const params = new URLSearchParams({
                  gameName: gameName || "",
                  tagLine: tagLine || "",
                  region,
                });
                router.push(`/dashboard?${params.toString()}`);
              }}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Button>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground tracking-wide">
                AI COACH
              </span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--success)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--success)]" />
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              <span className="text-foreground font-medium">{account.gameName}</span>
              <span className="text-primary">#{account.tagLine}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSession}
              disabled={isClearing || messages.length === 0}
              className="text-muted-foreground hover:text-destructive gap-1 text-xs h-7"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden max-w-[1600px] mx-auto w-full">
        {/* Left Panel - Match Cards */}
        <div className="w-72 lg:w-80 border-r border-border bg-card/30 flex flex-col shrink-0">
          {/* Player Info */}
          <div className="p-3 border-b border-border">
            <div className="flex items-center gap-2.5">
              {mmrData?.images?.small && (
                <img
                  src={mmrData.images.small}
                  alt={mmrData.currenttierpatched}
                  className="w-8 h-8"
                />
              )}
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {mmrData?.currenttierpatched || "Unranked"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {mmrData?.ranking_in_tier ?? 0} RR
                  {mmrData?.mmr_change_to_last_game !== undefined && (
                    <span
                      className={
                        mmrData.mmr_change_to_last_game >= 0
                          ? "text-[var(--success)] ml-1"
                          : "text-destructive ml-1"
                      }
                    >
                      ({mmrData.mmr_change_to_last_game >= 0 ? "+" : ""}
                      {mmrData.mmr_change_to_last_game})
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="px-2 pt-2">
            <div className="flex rounded-lg bg-secondary p-0.5 gap-0.5">
              <button
                onClick={() => setChatMode("general")}
                className={`flex-1 text-[11px] font-medium py-1.5 rounded-md transition-all ${
                  chatMode === "general"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                General
              </button>
              <button
                onClick={() => setChatMode("match")}
                className={`flex-1 text-[11px] font-medium py-1.5 rounded-md transition-all ${
                  chatMode === "match"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Match
              </button>
            </div>
          </div>

          {/* Panel Content */}
          <div className="p-2 flex-1 overflow-hidden">
            {chatMode === "general" ? (
              <div className="flex flex-col gap-3 px-1">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Overall Analysis
                </p>
                <div className="rounded-lg border border-border bg-card p-3 flex flex-col gap-2">
                  <p className="text-xs text-foreground font-medium">
                    {matches.length} matches loaded
                  </p>
                  {(() => {
                    let w = 0;
                    let totalK = 0, totalD = 0;
                    matches.forEach((m) => {
                      const p = findPlayerInMatch(m, account.puuid);
                      if (!p) return;
                      const tk = p.team.toLowerCase() as "red" | "blue";
                      if (m.teams?.[tk]?.has_won) w++;
                      totalK += p.stats.kills;
                      totalD += p.stats.deaths;
                    });
                    const wr = matches.length > 0 ? Math.round((w / matches.length) * 100) : 0;
                    const kd = totalD > 0 ? (totalK / totalD).toFixed(2) : totalK.toString();
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">Win Rate</span>
                          <span className={`text-xs font-bold ${wr >= 50 ? "text-[var(--success)]" : "text-destructive"}`}>
                            {wr}%
                          </span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${wr >= 50 ? "bg-[var(--success)]" : "bg-destructive"}`}
                            style={{ width: `${wr}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">K/D Ratio</span>
                          <span className="text-xs font-bold text-foreground">{kd}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">Record</span>
                          <span className="text-xs text-foreground">
                            <span className="text-[var(--success)]">{w}W</span>
                            {" - "}
                            <span className="text-destructive">{matches.length - w}L</span>
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Ask about your overall performance, trends, weaknesses, agent pool, or map performance across all recent matches.
                </p>
              </div>
            ) : (
              <>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
                  Select a match to discuss
                </p>
                <ScrollArea className="h-full">
                  <div className="flex flex-col gap-1.5 pr-2 pb-4">
                    {matches.map((match, idx) => (
                      <MatchCard
                        key={match.metadata.matchid}
                        match={match}
                        puuid={account.puuid}
                        isSelected={idx === selectedMatchIdx}
                        onClick={() => setSelectedMatchIdx(idx)}
                      />
                    ))}
                    {matches.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-8">
                        No recent matches found.
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Chat */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chat Messages */}
          <ScrollArea className="flex-1 overflow-hidden">
            <div className="p-4 flex flex-col gap-3 min-h-full">
              {/* Welcome message */}
              {messages.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
                    <Crosshair className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground mb-1">
                    {chatMode === "general" ? "Overall Performance Coach" : "Match Analysis Coach"}
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-md mb-1">
                    {chatMode === "general"
                      ? "Ask me about your overall performance, trends, agent pool, map win rates, or what you should focus on improving."
                      : "Select a match on the left and ask me anything about that specific game."}
                  </p>
                  <Badge variant="outline" className="text-[10px] mb-6 border-primary/30 text-primary">
                    {chatMode === "general" ? "Analyzing all matches" : "Single match mode"}
                  </Badge>
                  <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                    {(chatMode === "general"
                      ? [
                          "What are my biggest weaknesses right now?",
                          "How is my agent pool looking?",
                          "Which maps should I avoid?",
                          "Am I improving or declining?",
                        ]
                      : [
                          "What should I improve based on this match?",
                          "Why did I lose this game?",
                          "How can I improve my headshot percentage?",
                          "Break down my round-by-round performance",
                        ]
                    ).map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => {
                          setInputValue(suggestion);
                          inputRef.current?.focus();
                        }}
                        className="text-xs px-3 py-1.5 rounded-full border border-border bg-secondary hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages */}
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
                      msg.role === "user"
                        ? "bg-primary/15 border border-primary/20 text-foreground"
                        : "bg-secondary border border-border text-foreground"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm prose-invert max-w-none [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-foreground [&_li]:text-sm [&_li]:text-foreground [&_strong]:text-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_code]:text-primary [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_ul]:my-1 [&_ol]:my-1 [&_p]:my-1">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))}

              {isSending && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t border-border bg-card/50 p-3 shrink-0">
            {/* Context indicator */}
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">
                {chatMode === "general" ? "Context:" : "Discussing:"}
              </span>
              <Badge variant="outline" className="text-[10px] py-0 h-5 border-primary/30 text-primary">
                {chatMode === "general"
                  ? `All ${matches.length} matches`
                  : (() => {
                      if (!selectedMatch || !account) return "No match selected";
                      const p = findPlayerInMatch(selectedMatch, account.puuid);
                      const teamKey = (p?.team.toLowerCase() || "blue") as "red" | "blue";
                      const isWin = selectedMatch.teams?.[teamKey]?.has_won ?? false;
                      return `${isWin ? "W" : "L"} - ${selectedMatch.metadata.map} (${p?.character || "?"})`;
                    })()
                }
              </Badge>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask your coach anything..."
                disabled={isSending}
                className="flex-1 bg-secondary border-border text-foreground placeholder:text-muted-foreground h-10"
              />
              <Button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                className="bg-primary hover:bg-primary/90 text-primary-foreground h-10 px-4"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CoachPage() {
  return (
    <Suspense
      fallback={
        <main className="h-screen bg-background flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </main>
      }
    >
      <CoachContent />
    </Suspense>
  );
}
