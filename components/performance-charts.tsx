"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

interface PerMatchData {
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
}

interface PerformanceChartsProps {
  perMatchData: PerMatchData[];
  headshots: number;
  bodyshots: number;
  legshots: number;
  agentStats: Record<
    string,
    {
      picks: number;
      wins: number;
      kills: number;
      deaths: number;
      assists: number;
      agentIcon: string;
    }
  >;
  avgACS: number;
  avgDamagePerRound: number;
  totalDamageMade: number;
  totalDamageReceived: number;
}

const COLORS = {
  primary: "#FF4655",
  success: "#10b981",
  blue: "#3b82f6",
  amber: "#f59e0b",
  muted: "#4b5563",
};

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export function PerformanceCharts({
  perMatchData,
  headshots,
  bodyshots,
  legshots,
  agentStats,
  avgACS,
  avgDamagePerRound,
  totalDamageMade,
  totalDamageReceived,
}: PerformanceChartsProps) {
  const kdaChartData = [...perMatchData].reverse().map((m, i) => ({
    name: `G${i + 1}`,
    map: m.map,
    Kills: m.kills,
    Deaths: m.deaths,
    Assists: m.assists,
    isWin: m.isWin,
  }));

  const acsTrendData = [...perMatchData].reverse().map((m, i) => ({
    name: `G${i + 1}`,
    map: m.map,
    ACS: m.acs,
    "HS%": m.headshotPct,
  }));

  const totalShots = headshots + bodyshots + legshots;
  const shotDistribution = [
    { name: "Headshots", value: headshots, pct: totalShots > 0 ? ((headshots / totalShots) * 100).toFixed(1) : "0" },
    { name: "Bodyshots", value: bodyshots, pct: totalShots > 0 ? ((bodyshots / totalShots) * 100).toFixed(1) : "0" },
    { name: "Legshots", value: legshots, pct: totalShots > 0 ? ((legshots / totalShots) * 100).toFixed(1) : "0" },
  ];
  const shotColors = [COLORS.primary, COLORS.blue, COLORS.muted];

  const agentEntries = Object.entries(agentStats)
    .sort(([, a], [, b]) => b.picks - a.picks)
    .slice(0, 6);

  const agentRadarData = agentEntries.map(([agent, data]) => ({
    agent,
    "Games Played": data.picks,
    "Win Rate": data.picks > 0 ? Math.round((data.wins / data.picks) * 100) : 0,
    "Avg K/D":
      data.deaths > 0
        ? parseFloat((data.kills / data.deaths).toFixed(2))
        : data.kills,
  }));

  const damageChartData = [...perMatchData].reverse().map((m, i) => ({
    name: `G${i + 1}`,
    map: m.map,
    "Damage Dealt": m.damageMade,
    "Damage Received": m.damageReceived,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            K/D/A Per Match
          </CardTitle>
          <CardDescription className="text-xs">
            Recent match performance breakdown
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kdaChartData} barGap={1}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Kills" fill={COLORS.primary} radius={[2, 2, 0, 0]} />
                <Bar dataKey="Deaths" fill={COLORS.muted} radius={[2, 2, 0, 0]} />
                <Bar dataKey="Assists" fill={COLORS.success} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS.primary }} />
              <span className="text-xs text-muted-foreground">Kills</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS.muted }} />
              <span className="text-xs text-muted-foreground">Deaths</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS.success }} />
              <span className="text-xs text-muted-foreground">Assists</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            ACS Trend
          </CardTitle>
          <CardDescription className="text-xs">
            Average Combat Score over recent matches (avg: {avgACS})
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={acsTrendData}>
                <defs>
                  <linearGradient id="acsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="ACS"
                  stroke={COLORS.primary}
                  fill="url(#acsGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            Shot Distribution
          </CardTitle>
          <CardDescription className="text-xs">
            Hit placement accuracy across all matches
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="h-[200px] w-[200px] flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={shotDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {shotDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={shotColors[index]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-3 flex-1">
              {shotDistribution.map((shot, i) => (
                <div key={shot.name}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: shotColors[i] }}
                      />
                      <span className="text-sm text-foreground">{shot.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {shot.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${shot.pct}%`,
                        backgroundColor: shotColors[i],
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {shot.value} hits
                  </p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            Damage Per Match
          </CardTitle>
          <CardDescription className="text-xs">
            Avg DMG/Round: {avgDamagePerRound}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={damageChartData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  axisLine={{ stroke: "#2a3142" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="Damage Dealt"
                  fill={COLORS.primary}
                  radius={[2, 2, 0, 0]}
                />
                <Bar
                  dataKey="Damage Received"
                  fill={COLORS.muted}
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS.primary }} />
              <span className="text-xs text-muted-foreground">Dealt</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS.muted }} />
              <span className="text-xs text-muted-foreground">Received</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {agentRadarData.length > 0 && (
        <Card className="border-border bg-card lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground">
              Agent Performance
            </CardTitle>
            <CardDescription className="text-xs">
              Top agents by games played with win rate and K/D
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-3">
                {agentEntries.map(([agent, data]) => {
                  const winRate =
                    data.picks > 0
                      ? Math.round((data.wins / data.picks) * 100)
                      : 0;
                  const kd =
                    data.deaths > 0
                      ? (data.kills / data.deaths).toFixed(2)
                      : data.kills.toFixed(2);
                  return (
                    <div key={agent} className="flex items-center gap-3">
                      {data.agentIcon && (
                        <img
                          src={data.agentIcon}
                          alt={agent}
                          className="w-8 h-8 rounded-full bg-secondary"
                          crossOrigin="anonymous"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground truncate">
                            {agent}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {data.picks} game{data.picks !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${winRate}%`,
                              backgroundColor:
                                winRate >= 50 ? COLORS.success : COLORS.primary,
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span
                            className="text-xs font-medium"
                            style={{
                              color:
                                winRate >= 50 ? COLORS.success : COLORS.primary,
                            }}
                          >
                            {winRate}% WR
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {kd} K/D
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {data.kills}K / {data.deaths}D / {data.assists}A
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={agentRadarData} cx="50%" cy="50%" outerRadius="70%">
                    <PolarGrid stroke="#2a3142" />
                    <PolarAngleAxis
                      dataKey="agent"
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                    />
                    <PolarRadiusAxis tick={{ fontSize: 9, fill: "#6b7280" }} />
                    <Radar
                      name="Win Rate"
                      dataKey="Win Rate"
                      stroke={COLORS.success}
                      fill={COLORS.success}
                      fillOpacity={0.2}
                    />
                    <Radar
                      name="Games Played"
                      dataKey="Games Played"
                      stroke={COLORS.primary}
                      fill={COLORS.primary}
                      fillOpacity={0.15}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 11 }}
                      formatter={(value: string) => (
                        <span style={{ color: "#9ca3af" }}>{value}</span>
                      )}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
