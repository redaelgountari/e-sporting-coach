"use client";

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Crosshair,
  Swords,
  Trophy,
  Target,
  TrendingUp,
  TrendingDown,
  Flame,
  Shield,
} from "lucide-react";

interface StatsOverviewProps {
  kills: number;
  deaths: number;
  assists: number;
  kda: string;
  headshotPercentage: string;
  wins: number;
  losses: number;
  winRate: string;
  avgACS: number;
  avgDamagePerRound: number;
  totalDamageMade: number;
  totalDamageReceived: number;
  mostPlayedAgent?: string;
  totalRoundsPlayed: number;
}

export function StatsOverview({
  kills,
  deaths,
  assists,
  kda,
  headshotPercentage,
  wins,
  losses,
  winRate,
  avgACS,
  avgDamagePerRound,
  totalDamageMade,
  totalDamageReceived,
  mostPlayedAgent,
  totalRoundsPlayed,
}: StatsOverviewProps) {
  const totalMatches = wins + losses;
  const avgKills = totalMatches > 0 ? (kills / totalMatches).toFixed(1) : "0.0";
  const avgDeaths = totalMatches > 0 ? (deaths / totalMatches).toFixed(1) : "0.0";
  const avgAssists = totalMatches > 0 ? (assists / totalMatches).toFixed(1) : "0.0";
  const kdRatio =
    deaths > 0 ? (kills / deaths).toFixed(2) : kills.toFixed(2);
  const isPositiveKD = parseFloat(kdRatio) >= 1;
  const isPositiveWR = parseFloat(winRate) >= 50;

  const stats = [
    {
      icon: Swords,
      label: "K/D/A",
      value: kda,
      subtitle: `${avgKills} / ${avgDeaths} / ${avgAssists} avg`,
      detail: `${kills}K ${deaths}D ${assists}A total`,
      color: parseFloat(kda) >= 1.5 ? "#10b981" : parseFloat(kda) >= 1 ? "#f59e0b" : "#FF4655",
    },
    {
      icon: Target,
      label: "K/D Ratio",
      value: kdRatio,
      subtitle: isPositiveKD ? "Positive" : "Negative",
      detail: `${kills} kills / ${deaths} deaths`,
      color: isPositiveKD ? "#10b981" : "#FF4655",
      trend: isPositiveKD,
    },
    {
      icon: Crosshair,
      label: "Headshot %",
      value: `${headshotPercentage}%`,
      subtitle: parseFloat(headshotPercentage) >= 25 ? "Great accuracy" : "Needs work",
      detail: `Over ${totalRoundsPlayed} rounds`,
      color: parseFloat(headshotPercentage) >= 25 ? "#10b981" : parseFloat(headshotPercentage) >= 15 ? "#f59e0b" : "#FF4655",
    },
    {
      icon: Trophy,
      label: "Win Rate",
      value: `${winRate}%`,
      subtitle: `${wins}W - ${losses}L`,
      detail: `${totalMatches} matches played`,
      color: isPositiveWR ? "#10b981" : "#FF4655",
      trend: isPositiveWR,
    },
    {
      icon: Flame,
      label: "Avg ACS",
      value: `${avgACS}`,
      subtitle: avgACS >= 200 ? "Excellent" : avgACS >= 150 ? "Good" : "Average",
      detail: `Per round combat score`,
      color: avgACS >= 200 ? "#10b981" : avgACS >= 150 ? "#f59e0b" : "#FF4655",
    },
    {
      icon: Shield,
      label: "ADR",
      value: `${avgDamagePerRound}`,
      subtitle: "Avg damage / round",
      detail: `${totalDamageMade.toLocaleString()} dealt total`,
      color: avgDamagePerRound >= 150 ? "#10b981" : avgDamagePerRound >= 100 ? "#f59e0b" : "#FF4655",
    },
  ];

  return (
    <div className="mb-6">
      <h2 className="text-lg font-bold text-foreground mb-3">
        Performance Overview
        <span className="text-sm font-normal text-muted-foreground ml-2">
          Last {totalMatches} matches
        </span>
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="border-border bg-card hover:bg-secondary/30 transition-colors py-0"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <stat.icon
                    className="w-3.5 h-3.5"
                    style={{ color: stat.color }}
                  />
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                    {stat.label}
                  </span>
                </div>
                {stat.trend !== undefined && (
                  <span>
                    {stat.trend ? (
                      <TrendingUp className="w-3 h-3 text-[#10b981]" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-[#FF4655]" />
                    )}
                  </span>
                )}
              </div>
              <p
                className="text-2xl font-bold mb-0.5"
                style={{ color: stat.color }}
              >
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground leading-tight">
                {stat.subtitle}
              </p>
              <p className="text-[10px] text-muted-foreground/70 mt-1 leading-tight">
                {stat.detail}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
