"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerHeader } from "@/components/player-header";
import { StatsOverview } from "@/components/stats-overview";
import { MatchDetail } from "@/components/match-detail";
import { PerformanceCharts } from "@/components/performance-charts";
import { SeasonHistory } from "@/components/season-history";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchPlayerAccount,
  fetchPlayerMMR,
  fetchMatchHistory,
  calculatePlayerStats,
  type Account,
  type MMRData,
  type Match,
} from "@/lib/valorant-api";
import { ArrowLeft, BarChart3, History, TrendingUp, Filter, X, Crosshair } from "lucide-react";
import Link from "next/link";

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [mmrData, setMMRData] = useState<MMRData | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [mapFilter, setMapFilter] = useState<string>("all");

  const gameName = searchParams.get("gameName");
  const tagLine = searchParams.get("tagLine");
  const region = searchParams.get("region") || "eu";

  useEffect(() => {
    if (!gameName || !tagLine) {
      router.push("/");
      return;
    }

    const loadPlayerData = async () => {
      setLoading(true);
      setError("");

      try {
        const accountData = await fetchPlayerAccount(gameName, tagLine, region);
        if (!accountData) {
          setError("Player not found. Please check your details.");
          setLoading(false);
          return;
        }

        setAccount(accountData);

        const [mmr, matchHistory] = await Promise.all([
          fetchPlayerMMR(gameName, tagLine, region),
          fetchMatchHistory(gameName, tagLine, region, 10),
        ]);

        setMMRData(mmr);
        setMatches(matchHistory);
      } catch (err) {
        setError("Failed to load player data. Please try again.");
        console.error("Error loading player data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadPlayerData();
  }, [gameName, tagLine, region, router]);

  if (loading) {
    return (
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <LoadingSkeleton />
        </div>
      </main>
    );
  }

  if (error || !account) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-4">
            {error || "Error loading player"}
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

  const playerPuuid = account.puuid;

  const uniqueModes = Array.from(new Set(matches.map((m) => m.metadata.mode))).sort();
  const uniqueMaps = Array.from(new Set(matches.map((m) => m.metadata.map))).sort();

  const filteredMatches = matches.filter((m) => {
    if (modeFilter !== "all" && m.metadata.mode !== modeFilter) return false;
    if (mapFilter !== "all" && m.metadata.map !== mapFilter) return false;
    return true;
  });

  const stats = calculatePlayerStats(filteredMatches, playerPuuid);
  const hasActiveFilters = modeFilter !== "all" || mapFilter !== "all";

  return (
    <main className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50 sticky top-0 z-20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Button
            onClick={() => router.push("/")}
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <Link
              href={`/coach?gameName=${encodeURIComponent(gameName || "")}&tagLine=${encodeURIComponent(tagLine || "")}&region=${region}`}
            >
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
              >
                <Crosshair className="w-3.5 h-3.5" />
                AI Coach
              </Button>
            </Link>
            <div className="text-sm text-muted-foreground">
              <span className="text-foreground font-medium">{account.gameName}</span>
              <span className="text-primary">#{account.tagLine}</span>
              <span className="ml-2 text-xs">({region.toUpperCase()})</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <PlayerHeader
          gameName={account.gameName}
          tagLine={account.tagLine}
          accountLevel={account.accountLevel}
          mmrData={mmrData}
          card={account.card}
          lastUpdate={account.lastUpdate}
        />

        <StatsOverview
          kills={stats.kills}
          deaths={stats.deaths}
          assists={stats.assists}
          kda={stats.kda}
          headshotPercentage={stats.headshotPercentage}
          wins={stats.wins}
          losses={stats.losses}
          winRate={stats.winRate}
          avgACS={stats.avgACS}
          avgDamagePerRound={stats.avgDamagePerRound}
          totalDamageMade={stats.totalDamageMade}
          totalDamageReceived={stats.totalDamageReceived}
          mostPlayedAgent={stats.mostPlayedAgent}
          totalRoundsPlayed={stats.totalRoundsPlayed}
        />

        <Tabs defaultValue="matches" className="mt-2">
          <TabsList className="bg-secondary border border-border">
            <TabsTrigger value="matches" className="gap-1.5 text-xs">
              <History className="w-3.5 h-3.5" />
              Matches
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1.5 text-xs">
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="seasons" className="gap-1.5 text-xs">
              <TrendingUp className="w-3.5 h-3.5" />
              Seasons
            </TabsTrigger>
          </TabsList>

          <TabsContent value="matches" className="mt-4">
            <div className="flex flex-col gap-3 mb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">
                  Recent Matches
                </h2>
                <span className="text-xs text-muted-foreground">
                  {filteredMatches.length} of {matches.length} matches
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Filter className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">Filters</span>
                </div>
                <Select value={modeFilter} onValueChange={setModeFilter}>
                  <SelectTrigger size="sm" className="h-8 text-xs bg-secondary border-border min-w-[120px]">
                    <SelectValue placeholder="All Modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modes</SelectItem>
                    {uniqueModes.map((mode) => (
                      <SelectItem key={mode} value={mode}>
                        {mode}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={mapFilter} onValueChange={setMapFilter}>
                  <SelectTrigger size="sm" className="h-8 text-xs bg-secondary border-border min-w-[120px]">
                    <SelectValue placeholder="All Maps" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Maps</SelectItem>
                    {uniqueMaps.map((map) => (
                      <SelectItem key={map} value={map}>
                        {map}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
                    onClick={() => {
                      setModeFilter("all");
                      setMapFilter("all");
                    }}
                  >
                    <X className="w-3 h-3" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
            {filteredMatches.length === 0 ? (
              <div className="bg-card border border-border rounded-lg p-8 text-center">
                <p className="text-muted-foreground">
                  {hasActiveFilters
                    ? "No matches found with the selected filters."
                    : "No recent matches found for this player."}
                </p>
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 text-xs"
                    onClick={() => {
                      setModeFilter("all");
                      setMapFilter("all");
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredMatches.map((match) => (
                  <MatchDetail
                    key={match.metadata.matchid}
                    match={match}
                    playerPuuid={playerPuuid}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="mt-4">
            <div className="mb-3">
              <h2 className="text-lg font-bold text-foreground">
                Performance Analytics
              </h2>
              <p className="text-xs text-muted-foreground">
                Detailed charts and breakdowns from{" "}
                {hasActiveFilters
                  ? `${filteredMatches.length} filtered matches`
                  : `your last ${matches.length} matches`}
              </p>
            </div>
            <PerformanceCharts
              perMatchData={stats.perMatchData}
              headshots={stats.headshots}
              bodyshots={stats.bodyshots}
              legshots={stats.legshots}
              agentStats={stats.agentStats}
              avgACS={stats.avgACS}
              avgDamagePerRound={stats.avgDamagePerRound}
              totalDamageMade={stats.totalDamageMade}
              totalDamageReceived={stats.totalDamageReceived}
            />
          </TabsContent>

          <TabsContent value="seasons" className="mt-4">
            {mmrData ? (
              <SeasonHistory mmrData={mmrData} />
            ) : (
              <div className="bg-card border border-border rounded-lg p-8 text-center">
                <p className="text-muted-foreground">
                  No ranked season data available.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background">
          <div className="max-w-7xl mx-auto px-4 py-8">
            <LoadingSkeleton />
          </div>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
