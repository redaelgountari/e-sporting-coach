"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { rankTiers } from "@/lib/valorant-api";
import type { MMRData } from "@/lib/valorant-api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface SeasonHistoryProps {
  mmrData: MMRData;
}

function parseSeasonLabel(key: string): string {
  const match = key.match(/e(\d+)a(\d+)/);
  if (!match) return key;
  return `E${match[1]}:A${match[2]}`;
}

export function SeasonHistory({ mmrData }: SeasonHistoryProps) {
  if (!mmrData.by_season) return null;

  const seasons = Object.entries(mmrData.by_season)
    .filter(([, data]) => !("error" in data) && data.number_of_games > 0)
    .map(([key, data]) => {
      if ("error" in data) return null;
      const winRate =
        data.number_of_games > 0
          ? Math.round((data.wins / data.number_of_games) * 100)
          : 0;
      const rankColor =
        rankTiers[data.final_rank_patched]?.color || "#9ca3af";
      return {
        key,
        label: parseSeasonLabel(key),
        wins: data.wins,
        games: data.number_of_games,
        losses: data.number_of_games - data.wins,
        rank: data.final_rank_patched,
        rankTier: data.final_rank,
        winRate,
        rankColor,
      };
    })
    .filter(Boolean) as Array<{
      key: string;
      label: string;
      wins: number;
      games: number;
      losses: number;
      rank: string;
      rankTier: number;
      winRate: number;
      rankColor: string;
    }>;

  if (seasons.length === 0) return null;

  const chartData = seasons.map((s) => ({
    name: s.label,
    Wins: s.wins,
    Losses: s.losses,
    "Win Rate": s.winRate,
    rank: s.rank,
  }));

  const rankProgressionData = seasons.map((s) => ({
    name: s.label,
    "Rank Tier": s.rankTier,
    rank: s.rank,
  }));

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-foreground">
          Season History
        </CardTitle>
        <CardDescription className="text-xs">
          Competitive performance across {seasons.length} seasons
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <p className="text-xs text-muted-foreground mb-2 font-medium">
            Wins/Losses by Season
          </p>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const data = payload[0]?.payload;
                    return (
                      <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
                        <p className="font-semibold text-foreground mb-1">
                          {label} - {data?.rank}
                        </p>
                        {payload.map((entry: any, i: number) => (
                          <p key={i} style={{ color: entry.color }}>
                            {String(entry.name)}: {entry.value}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <Bar dataKey="Wins" fill="#10b981" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Losses" fill="#FF4655" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
          {seasons.map((season) => (
            <div
              key={season.key}
              className="bg-secondary/40 rounded-lg p-2.5 border border-border/50"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-muted-foreground font-medium">
                  {season.label}
                </span>
                <span
                  className="text-[10px] font-bold"
                  style={{ color: season.rankColor }}
                >
                  {season.rank}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-sm font-bold text-foreground">
                  {season.winRate}%
                </span>
                <span className="text-[10px] text-muted-foreground">WR</span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                {season.wins}W {season.losses}L ({season.games}G)
              </p>
              <div className="w-full h-1 rounded-full bg-secondary mt-1.5">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${season.winRate}%`,
                    backgroundColor:
                      season.winRate >= 50 ? "#10b981" : "#FF4655",
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4 mt-3">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm bg-[#10b981]" />
            <span className="text-xs text-muted-foreground">Wins</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm bg-[#FF4655]" />
            <span className="text-xs text-muted-foreground">Losses</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
