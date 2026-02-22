"use client";

import { type MMRData, rankTiers } from "@/lib/valorant-api";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown } from "lucide-react";

interface PlayerHeaderProps {
  gameName: string;
  tagLine: string;
  accountLevel: number;
  mmrData: MMRData | null;
  card: {
    small: string;
    large: string;
    wide: string;
    id: string;
  } | null;
  lastUpdate: string;
}

export function PlayerHeader({
  gameName,
  tagLine,
  accountLevel,
  mmrData,
  card,
  lastUpdate,
}: PlayerHeaderProps) {
  const rankColor = mmrData
    ? rankTiers[mmrData.currenttierpatched]?.color ?? "#9ca3af"
    : "#9ca3af";

  const rrChange = mmrData?.mmr_change_to_last_game ?? 0;
  const isPositiveRR = rrChange >= 0;

  return (
    <div className="relative mb-6 rounded-xl overflow-hidden">
      {card?.wide && (
        <div className="absolute inset-0 z-0">
          <img
            src={card.wide}
            alt=""
            className="w-full h-full object-cover opacity-20"
            crossOrigin="anonymous"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/60" />
        </div>
      )}

      <div className="relative z-10 bg-card/80 border border-border rounded-xl p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
          <div className="relative flex-shrink-0">
            {card?.large ? (
              <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-border shadow-lg">
                <img
                  src={card.large}
                  alt={`${gameName}'s card`}
                  className="w-full h-full object-cover"
                  crossOrigin="anonymous"
                />
              </div>
            ) : (
              <div className="w-20 h-20 rounded-xl bg-secondary flex items-center justify-center border-2 border-border">
                <span className="text-2xl font-bold text-foreground">
                  {gameName.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-card border border-border rounded-md px-1.5 py-0.5">
              <span className="text-[10px] font-bold text-foreground">
                {accountLevel}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground truncate">
                {gameName}
              </h1>
              <span className="text-xl md:text-2xl font-semibold text-primary">
                #{tagLine}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-[10px] bg-secondary text-secondary-foreground">
                Level {accountLevel}
              </Badge>
              {lastUpdate && (
                <span className="text-xs text-muted-foreground">
                  Updated {lastUpdate}
                </span>
              )}
            </div>
          </div>

          {mmrData && (
            <div className="flex items-center gap-4 bg-secondary/50 rounded-xl p-4 border border-border/50">
              {mmrData.images?.large && (
                <img
                  src={mmrData.images.large}
                  alt={mmrData.currenttierpatched}
                  className="w-14 h-14 md:w-16 md:h-16"
                  crossOrigin="anonymous"
                />
              )}
              <div>
                <p
                  className="text-lg md:text-xl font-bold leading-tight"
                  style={{ color: rankColor }}
                >
                  {mmrData.currenttierpatched}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-sm font-semibold text-foreground">
                    {mmrData.ranking_in_tier} RR
                  </span>
                  <div
                    className="flex items-center gap-0.5 text-xs font-medium"
                    style={{ color: isPositiveRR ? "#10b981" : "#FF4655" }}
                  >
                    {isPositiveRR ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {isPositiveRR ? "+" : ""}
                    {rrChange}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  ELO: {mmrData.elo}
                </p>
              </div>
            </div>
          )}
        </div>

        {mmrData && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-border/50">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Peak Rank
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {mmrData.highest_rank?.patched_tier || "Unranked"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Current RR
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {mmrData.ranking_in_tier} / 100
              </p>
              <div className="w-full h-1 rounded-full bg-secondary mt-1">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${mmrData.ranking_in_tier}%`,
                    backgroundColor: rankColor,
                  }}
                />
              </div>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Last Game RR
              </p>
              <p
                className="text-sm font-semibold mt-0.5"
                style={{
                  color: isPositiveRR ? "#10b981" : "#FF4655",
                }}
              >
                {isPositiveRR ? "+" : ""}
                {rrChange} RR
              </p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Total ELO
              </p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {mmrData.elo}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
