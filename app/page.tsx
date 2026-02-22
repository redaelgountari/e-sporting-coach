"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const regions = [
  { value: "na", label: "North America" },
  { value: "eu", label: "Europe" },
  { value: "ap", label: "Asia Pacific" },
  { value: "kr", label: "Korea" },
  { value: "br", label: "Brazil" },
  { value: "latam", label: "Latin America" },
];

export default function Home() {
  const router = useRouter();
  const [gameName, setGameName] = useState("");
  const [tagLine, setTagLine] = useState("");
  const [region, setRegion] = useState("na");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!gameName.trim() || !tagLine.trim()) {
      setError("Please enter both game name and tag");
      return;
    }

    setLoading(true);

    try {
      const token = process.env.NEXT_PUBLIC_HENRIK_API_TOKEN;
      const response = await fetch(
        `https://api.henrikdev.xyz/valorant/v1/account/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
        {
          headers: {
            "Authorization": token || "",
          },
        }
      );

      if (!response.ok) {
        setError(
          "Player not found. Check your game name, tag, and region."
        );
        setLoading(false);
        return;
      }

      const searchParams = new URLSearchParams({
        gameName,
        tagLine,
        region,
      });
      router.push(`/dashboard?${searchParams.toString()}`);
    } catch (err) {
      setError("Failed to find player. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background relative flex items-center justify-center p-4 overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/5 blur-[120px] rounded-full" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2v-4h4v-2h-4zM6 34v-4h-2v4H0v2h4v4h2v-4h4v-2H6zM6 4V0h-2v4H0v2h4v4h2v-4h4v-2H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}
        />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="text-6xl font-black text-foreground mb-4 tracking-tighter uppercase italic">
            VALORANT
            <span className="text-primary not-italic block md:inline md:ml-2">STATS</span>
          </h1>
          <div className="h-1 w-20 bg-primary mx-auto mb-6" />
          <p className="text-muted-foreground text-sm uppercase tracking-[0.2em] font-medium">
            Competitive Intelligence
          </p>
        </div>

        <div className="bg-card/40 backdrop-blur-xl border border-white/5 rounded-none p-1 shadow-2xl animate-in fade-in zoom-in-95 duration-500 delay-200">
          <div className="border border-white/10 p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="relative group">
                  <label htmlFor="gameName" className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 ml-1">
                    Player Identity
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="gameName"
                      placeholder="NAME"
                      value={gameName}
                      onChange={(e) => setGameName(e.target.value)}
                      className="bg-black/40 border-white/10 text-foreground placeholder:text-muted-foreground/30 rounded-none h-12 focus-visible:ring-primary focus-visible:border-primary transition-all uppercase font-bold"
                    />
                    <div className="flex items-center text-muted-foreground/50 font-black text-xl italic px-1">#</div>
                    <Input
                      id="tagLine"
                      placeholder="TAG"
                      value={tagLine}
                      onChange={(e) => setTagLine(e.target.value)}
                      className="bg-black/40 border-white/10 text-foreground placeholder:text-muted-foreground/30 rounded-none h-12 w-24 focus-visible:ring-primary focus-visible:border-primary transition-all uppercase font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="region" className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 ml-1">
                    Deployment Region
                  </label>
                  <div className="relative">
                    <select
                      id="region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full h-12 px-4 bg-black/40 border border-white/10 text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary appearance-none rounded-none uppercase text-xs font-bold tracking-widest transition-all cursor-pointer hover:bg-black/60"
                    >
                      {regions.map((r) => (
                        <option key={r.value} value={r.value} className="bg-[#0a0e1a]">
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-primary" />
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-primary/5 border-l-2 border-primary p-3 animate-in fade-in slide-in-from-left-2 duration-300">
                  <p className="text-primary text-[10px] font-bold uppercase tracking-wider">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-[0.2em] rounded-none h-14 group relative overflow-hidden transition-all duration-300 active:scale-[0.98]"
              >
                <span className="relative z-10">{loading ? "INITIALIZING SCAN..." : "INITIATE SCAN"}</span>
                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-[-20deg]" />
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/5">
              <div className="flex items-center justify-between opacity-40 hover:opacity-100 transition-opacity">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.3em]">Operational Status</span>
                <span className="flex items-center gap-1.5 text-[9px] font-bold text-success uppercase tracking-widest">
                  <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  Systems Nominal
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center animate-in fade-in duration-1000 delay-500">
          <p className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-[0.5em]">
            Authorized Access Only
          </p>
        </div>
      </div>
    </main>
  );
}
