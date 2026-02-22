"use client";

import { useState } from "react";
import { type Match, type MatchPlayer, findPlayerInMatch } from "@/lib/valorant-api";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Shield,
  Swords,
  Clock,
  MapPin,
  Target,
  Zap,
} from "lucide-react";

interface MatchDetailProps {
  match: Match;
  playerPuuid: string;
}

function PlayerRow({
  player,
  roundsPlayed,
  isCurrentPlayer,
}: {
  player: MatchPlayer;
  roundsPlayed: number;
  isCurrentPlayer: boolean;
}) {
  const totalShots =
    player.stats.headshots + player.stats.bodyshots + player.stats.legshots;
  const headshotPct =
    totalShots > 0
      ? ((player.stats.headshots / totalShots) * 100).toFixed(0)
      : "0";
  const acs =
    roundsPlayed > 0 ? Math.round(player.stats.score / roundsPlayed) : 0;
  const kd =
    player.stats.deaths > 0
      ? (player.stats.kills / player.stats.deaths).toFixed(2)
      : player.stats.kills.toFixed(2);
  const adr =
    roundsPlayed > 0 ? Math.round(player.damage_made / roundsPlayed) : 0;

  return (
    <TableRow
      className={
        isCurrentPlayer
          ? "bg-primary/5 border-l-2 border-l-primary"
          : ""
      }
    >
      <TableCell>
        <div className="flex items-center gap-2">
          {player.assets?.agent?.small && (
            <img
              src={player.assets.agent.small}
              alt={player.character}
              className="w-7 h-7 rounded-full bg-secondary"
              crossOrigin="anonymous"
            />
          )}
          <div>
            <p
              className={`text-xs font-medium ${isCurrentPlayer ? "text-primary" : "text-foreground"
                }`}
            >
              {player.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {player.character}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-center">
        <span className="text-xs font-semibold text-foreground">{acs}</span>
      </TableCell>
      <TableCell className="text-center">
        <span className="text-xs text-foreground">
          {player.stats.kills}/{player.stats.deaths}/{player.stats.assists}
        </span>
      </TableCell>
      <TableCell className="text-center">
        <span
          className="text-xs font-medium"
          style={{
            color: parseFloat(kd) >= 1 ? "#10b981" : "#FF4655",
          }}
        >
          {kd}
        </span>
      </TableCell>
      <TableCell className="text-center">
        <span className="text-xs text-foreground">{adr}</span>
      </TableCell>
      <TableCell className="text-center">
        <span className="text-xs text-foreground">{headshotPct}%</span>
      </TableCell>
      <TableCell className="text-center hidden md:table-cell">
        <span className="text-xs text-muted-foreground">
          {player.currenttier_patched || "Unrated"}
        </span>
      </TableCell>
    </TableRow>
  );
}

function TeamTable({
  players,
  team,
  roundsPlayed,
  playerPuuid,
  teamResult,
}: {
  players: MatchPlayer[];
  team: "Blue" | "Red";
  roundsPlayed: number;
  playerPuuid: string;
  teamResult: { has_won: boolean; rounds_won: number };
}) {
  const sorted = [...players].sort(
    (a, b) => b.stats.score - a.stats.score
  );
  const teamColor = team === "Blue" ? "#3b82f6" : "#FF4655";

  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2 px-1">
        <div
          className="w-1.5 h-4 rounded-full"
          style={{ backgroundColor: teamColor }}
        />
        <span className="text-xs font-semibold text-foreground">
          {team} Team
        </span>
        <Badge
          variant={teamResult.has_won ? "default" : "secondary"}
          className={`text-[10px] px-1.5 py-0 ${teamResult.has_won
              ? "bg-[#10b981] text-[#ffffff]"
              : "bg-secondary text-muted-foreground"
            }`}
        >
          {teamResult.has_won ? "WIN" : "LOSS"} - {teamResult.rounds_won} Rounds
        </Badge>
      </div>
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50 hover:bg-secondary/50">
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground w-[180px]">
                Player
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center">
                ACS
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center">
                K/D/A
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center">
                K/D
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center">
                ADR
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center">
                HS%
              </TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground text-center hidden md:table-cell">
                Rank
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((player) => (
              <PlayerRow
                key={player.puuid}
                player={player}
                roundsPlayed={roundsPlayed}
                isCurrentPlayer={player.puuid === playerPuuid}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function MatchDetail({ match, playerPuuid }: MatchDetailProps) {
  const [expanded, setExpanded] = useState(false);
  const player = findPlayerInMatch(match, playerPuuid);
  if (!player) return null;

  const teamKey = player.team.toLowerCase() as "red" | "blue";
  const team = match.teams?.[teamKey];
  const isWin = team?.has_won ?? false;

  const blueScore = match.teams?.blue?.rounds_won ?? 0;
  const redScore = match.teams?.red?.rounds_won ?? 0;

  const mapName = match.metadata.map || "Unknown";
  const gameDate = new Date(match.metadata.game_start * 1000);
  const timeAgo = formatDistanceToNow(gameDate, { addSuffix: true });
  const gameLengthMinutes = Math.floor(match.metadata.game_length / 60);
  const gameLengthSeconds = Math.floor(match.metadata.game_length % 60);

  const totalShots =
    player.stats.headshots + player.stats.bodyshots + player.stats.legshots;
  const headshotPct =
    totalShots > 0
      ? ((player.stats.headshots / totalShots) * 100).toFixed(1)
      : "0.0";

  const acs =
    match.metadata.rounds_played > 0
      ? Math.round(player.stats.score / match.metadata.rounds_played)
      : 0;
  const adr =
    match.metadata.rounds_played > 0
      ? Math.round(player.damage_made / match.metadata.rounds_played)
      : 0;
  const kd =
    player.stats.deaths > 0
      ? (player.stats.kills / player.stats.deaths).toFixed(2)
      : player.stats.kills.toFixed(2);

  const borderColor = isWin ? "#10b981" : "#FF4655";

  const bluePlayers = match.players?.blue || [];
  const redPlayers = match.players?.red || [];

  return (
    <div
      className={`bg-card border border-border rounded-lg overflow-hidden transition-all`}
      style={{ borderLeftWidth: "3px", borderLeftColor: borderColor }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-3 md:p-4 hover:bg-secondary/30 transition-colors cursor-pointer"
        aria-expanded={expanded}
        aria-label={`${isWin ? "Win" : "Loss"} on ${mapName}`}
      >
        <div className="flex items-center gap-3 md:gap-4">
          {player.assets?.agent?.small && (
            <img
              src={player.assets.agent.small}
              alt={player.character}
              className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-secondary flex-shrink-0"
              crossOrigin="anonymous"
            />
          )}

          <div className="min-w-[80px]">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: borderColor }}
              >
                {isWin ? "Victory" : "Defeat"}
              </span>
            </div>
            <p className="text-sm font-semibold text-foreground">{mapName}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-muted-foreground">
                {match.metadata.mode}
              </span>
              <span className="text-xs text-muted-foreground">-</span>
              <span className="text-xs text-muted-foreground">
                {player.team === "Blue" ? blueScore : redScore} :{" "}
                {player.team === "Blue" ? redScore : blueScore}
              </span>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-3 md:grid-cols-6 gap-2 md:gap-4">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">K/D/A</p>
              <p className="text-sm font-semibold text-foreground">
                {player.stats.kills}/{player.stats.deaths}/{player.stats.assists}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">K/D</p>
              <p
                className="text-sm font-semibold"
                style={{
                  color: parseFloat(kd) >= 1 ? "#10b981" : "#FF4655",
                }}
              >
                {kd}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">ACS</p>
              <p className="text-sm font-semibold text-foreground">{acs}</p>
            </div>
            <div className="text-center hidden md:block">
              <p className="text-xs text-muted-foreground">ADR</p>
              <p className="text-sm font-semibold text-foreground">{adr}</p>
            </div>
            <div className="text-center hidden md:block">
              <p className="text-xs text-muted-foreground">HS%</p>
              <p className="text-sm font-semibold text-foreground">
                {headshotPct}%
              </p>
            </div>
            <div className="text-center hidden md:block">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="text-sm font-semibold text-foreground">
                {player.stats.score}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className="text-[10px] text-muted-foreground">{timeAgo}</span>
            <span className="text-[10px] text-muted-foreground">
              {gameLengthMinutes}:{String(gameLengthSeconds).padStart(2, "0")}
            </span>
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border px-3 md:px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-secondary/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Swords className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Damage
                </span>
              </div>
              <p className="text-lg font-bold text-foreground">
                {player.damage_made.toLocaleString()}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {adr} ADR - Received: {player.damage_received.toLocaleString()}
              </p>
            </div>
            <div className="bg-secondary/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Crosshair className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Accuracy
                </span>
              </div>
              <p className="text-lg font-bold text-foreground">{headshotPct}%</p>
              <p className="text-[10px] text-muted-foreground">
                HS: {player.stats.headshots} / BS: {player.stats.bodyshots} / LS:{" "}
                {player.stats.legshots}
              </p>
            </div>
            <div className="bg-secondary/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Shield className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Economy
                </span>
              </div>
              <p className="text-lg font-bold text-foreground">
                {player.economy?.spent?.average
                  ? Math.round(player.economy.spent.average).toLocaleString()
                  : "N/A"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                Avg Spend/Round - Total:{" "}
                {player.economy?.spent?.overall?.toLocaleString() || "N/A"}
              </p>
            </div>
            <div className="bg-secondary/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Abilities
                </span>
              </div>
              <p className="text-lg font-bold text-foreground">
                {(player.ability_casts?.c_cast || 0) +
                  (player.ability_casts?.q_cast || 0) +
                  (player.ability_casts?.e_cast || 0) +
                  (player.ability_casts?.x_cast || 0)}
              </p>
              <p className="text-[10px] text-muted-foreground">
                C:{player.ability_casts?.c_cast || 0} Q:
                {player.ability_casts?.q_cast || 0} E:
                {player.ability_casts?.e_cast || 0} X:
                {player.ability_casts?.x_cast || 0}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground bg-secondary/30 rounded-lg px-3 py-2">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span>{match.metadata.cluster}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>
                {gameLengthMinutes}:{String(gameLengthSeconds).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Target className="w-3 h-3" />
              <span>{match.metadata.rounds_played} rounds</span>
            </div>
            <span>{match.metadata.game_start_patched}</span>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">
              Scoreboard
            </h4>
            <TeamTable
              players={bluePlayers}
              team="Blue"
              roundsPlayed={match.metadata.rounds_played}
              playerPuuid={playerPuuid}
              teamResult={match.teams.blue}
            />
            <TeamTable
              players={redPlayers}
              team="Red"
              roundsPlayed={match.metadata.rounds_played}
              playerPuuid={playerPuuid}
              teamResult={match.teams.red}
            />
          </div>
        </div>
      )}
    </div>
  );
}
