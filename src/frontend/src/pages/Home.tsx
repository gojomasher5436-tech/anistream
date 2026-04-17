import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  Flame,
  Play,
  Sparkles,
  Star,
  Sword,
  TrendingUp,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import {
  apiClaimDailyLogin,
  apiGetDailyMissions,
  apiGetUserCredits,
  apiGetUserLevel,
  apiGetVideos,
} from "../api";
import { VideoCard } from "../components/VideoCard";
import { useAuthStore } from "../store";
import type { Video } from "../types";

// ── Genre tab config ──────────────────────────────────────────────────────────
const GENRE_TABS = [
  { label: "Action", icon: <Sword className="w-3.5 h-3.5" /> },
  { label: "Drama", icon: <Star className="w-3.5 h-3.5" /> },
  { label: "Comedy", icon: <Sparkles className="w-3.5 h-3.5" /> },
  { label: "Slice of Life", icon: <Zap className="w-3.5 h-3.5" /> },
];

// ── Scroll row helper ─────────────────────────────────────────────────────────
function ScrollRow({ children }: { children: React.ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  function onMouseDown(e: React.MouseEvent) {
    if (!rowRef.current) return;
    isDragging.current = true;
    startX.current = e.pageX - rowRef.current.offsetLeft;
    scrollLeft.current = rowRef.current.scrollLeft;
    rowRef.current.style.cursor = "grabbing";
  }
  function onMouseUp() {
    isDragging.current = false;
    if (rowRef.current) rowRef.current.style.cursor = "grab";
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!isDragging.current || !rowRef.current) return;
    e.preventDefault();
    const x = e.pageX - rowRef.current.offsetLeft;
    const walk = (x - startX.current) * 1.5;
    rowRef.current.scrollLeft = scrollLeft.current - walk;
  }

  return (
    <div
      ref={rowRef}
      className="flex gap-4 overflow-x-auto pb-2 select-none cursor-grab"
      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onMouseMove={onMouseMove}
    >
      {children}
    </div>
  );
}

// ── Row skeleton ──────────────────────────────────────────────────────────────
function RowSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: 6 }, (_, i) => `skel-${i}`).map((k) => (
        <div key={k} className="shrink-0 w-[200px] space-y-2">
          <Skeleton className="aspect-video rounded-xl w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

// ── Video row item (fixed width for horizontal scroll) ───────────────────────
function VideoRowItem({ video, index }: { video: Video; index: number }) {
  return (
    <div className="shrink-0 w-[200px] sm:w-[220px] md:w-[240px]">
      <VideoCard video={video} index={index} />
    </div>
  );
}

// ── Featured banner ───────────────────────────────────────────────────────────
function FeaturedBanner({ video }: { video: Video }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="relative rounded-2xl overflow-hidden border border-border/30 shadow-elevated"
      data-ocid="home.featured_banner"
    >
      <div className="aspect-[21/7] sm:aspect-[21/8] relative">
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/30 via-accent/20 to-background" />
        )}
        {/* gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
      </div>

      <div className="absolute inset-0 flex items-center px-6 sm:px-10">
        <div className="max-w-md space-y-3">
          <Badge className="bg-primary/20 text-primary border-primary/30 font-semibold text-xs">
            {video.genre}
          </Badge>
          <h2 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl leading-tight line-clamp-2">
            {video.title}
          </h2>
          <p className="text-sm text-muted-foreground line-clamp-2 hidden sm:block">
            {video.description}
          </p>
          <Link to="/video/$id" params={{ id: String(video.id) }}>
            <Button
              data-ocid="home.featured_watch_button"
              className="gap-2 mt-1 bg-primary hover:bg-primary/90 shadow-glow"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch Now
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

// ── Gamification sidebar ──────────────────────────────────────────────────────
function GamificationPanel() {
  const token = useAuthStore((s) => s.token);
  const loginStreak = useAuthStore((s) => s.loginStreak);
  const queryClient = useQueryClient();

  const { data: userLevel } = useQuery({
    queryKey: ["userLevel", token],
    queryFn: () => apiGetUserLevel(token!),
    enabled: !!token,
    staleTime: 60_000,
  });

  const { data: credits } = useQuery({
    queryKey: ["userCredits", token],
    queryFn: () => apiGetUserCredits(token!),
    enabled: !!token,
    staleTime: 60_000,
  });

  const { data: missions } = useQuery({
    queryKey: ["dailyMissions", token],
    queryFn: () => apiGetDailyMissions(token!),
    enabled: !!token,
    staleTime: 60_000,
  });

  const claimMutation = useMutation({
    mutationFn: () => apiClaimDailyLogin(token!),
    onSuccess: (newBal) => {
      queryClient.setQueryData(["userCredits", token], newBal);
    },
  });

  const xpProgress = userLevel
    ? Math.min(100, Math.round((Number(userLevel.xp) % 1000) / 10))
    : 0;

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="hidden xl:flex flex-col gap-4 w-72 shrink-0"
      data-ocid="home.gamification_panel"
    >
      {/* Level card */}
      <div className="bg-card border border-border/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Your Level
          </span>
          <Badge className="bg-primary/20 text-primary border-primary/30 font-bold">
            Lv.{userLevel ? Number(userLevel.level) : "—"}
          </Badge>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>XP Progress</span>
            <span>{userLevel ? Number(userLevel.xp) % 1000 : 0}/1000</span>
          </div>
          <Progress
            value={xpProgress}
            className="h-2 bg-muted"
            data-ocid="home.xp_progress"
          />
        </div>
        {userLevel?.badges && userLevel.badges.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {userLevel.badges.slice(0, 4).map((b) => (
              <Badge
                key={b}
                variant="secondary"
                className="text-[10px] bg-accent/15 text-accent border-0"
              >
                {b}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Streak + Credits */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card border border-border/40 rounded-2xl p-3 text-center">
          <div className="text-2xl mb-0.5">🔥</div>
          <div className="font-display font-bold text-lg leading-tight">
            {loginStreak}
          </div>
          <div className="text-[11px] text-muted-foreground">day streak</div>
        </div>
        <div className="bg-card border border-border/40 rounded-2xl p-3 text-center">
          <div className="text-2xl mb-0.5">⭐</div>
          <div className="font-display font-bold text-lg leading-tight">
            {credits !== undefined ? Number(credits) : "—"}
          </div>
          <div className="text-[11px] text-muted-foreground">credits</div>
        </div>
      </div>

      {/* Daily login claim */}
      <Button
        data-ocid="home.claim_daily_button"
        onClick={() => claimMutation.mutate()}
        disabled={claimMutation.isPending || claimMutation.isSuccess}
        className="w-full gap-2 bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
      >
        <Zap className="w-4 h-4" />
        {claimMutation.isSuccess
          ? "Claimed! +5 Credits"
          : claimMutation.isPending
            ? "Claiming…"
            : "Claim Daily Bonus (+5)"}
      </Button>

      {/* Daily missions */}
      <div className="bg-card border border-border/40 rounded-2xl p-4 space-y-3">
        <h3 className="font-display font-bold text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          Daily Missions
        </h3>
        {missions ? (
          missions.slice(0, 3).map((m, i) => {
            const pct = Math.min(
              100,
              m.target > 0n
                ? Math.round((Number(m.progress) / Number(m.target)) * 100)
                : 0,
            );
            return (
              <div
                key={String(m.id)}
                className="space-y-1.5"
                data-ocid={`home.mission.item.${i + 1}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs leading-snug flex-1 min-w-0">
                    {m.description}
                  </span>
                  <Badge
                    variant="secondary"
                    className="shrink-0 text-[10px] bg-primary/15 text-primary border-0"
                  >
                    +{Number(m.reward)}
                  </Badge>
                </div>
                <Progress
                  value={pct}
                  className="h-1.5 bg-muted"
                  data-ocid={`home.mission.progress.${i + 1}`}
                />
                <div className="text-[10px] text-muted-foreground">
                  {Number(m.progress)}/{Number(m.target)}
                  {m.completed && (
                    <span className="ml-2 text-primary font-semibold">
                      ✓ Done
                    </span>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="space-y-3">
            {[1, 2, 3].map((k) => (
              <div key={k} className="space-y-1.5">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-1.5 w-full" />
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.aside>
  );
}

// ── Main Home page ────────────────────────────────────────────────────────────
export default function Home() {
  const token = useAuthStore((s) => s.token);
  const [activeGenre, setActiveGenre] = useState("Action");

  // All hooks first — never conditionally
  const { data: trending, isLoading: loadingTrending } = useQuery({
    queryKey: ["videos", "trending"],
    queryFn: () => apiGetVideos(null, "trending", 8, 0),
    staleTime: 60_000,
  });

  const { data: newest, isLoading: loadingNewest } = useQuery({
    queryKey: ["videos", "newest"],
    queryFn: () => apiGetVideos(null, "newest", 8, 0),
    staleTime: 60_000,
  });

  const { data: genreVideos, isLoading: loadingGenre } = useQuery({
    queryKey: ["videos", "genre", activeGenre],
    queryFn: () => apiGetVideos(activeGenre, "trending", 8, 0),
    staleTime: 60_000,
  });

  const featuredVideo = trending?.[0];

  return (
    <div className="min-h-screen">
      {/* ── Hero Section ────────────────────────────────────────────────── */}
      <section
        data-ocid="home.hero_section"
        className="relative overflow-hidden"
      >
        <div className="absolute inset-0">
          <img
            src="/assets/generated/hero-banner.dim_1920x540.jpg"
            alt="AniStream Hero"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/50 to-background" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        </div>

        <div className="relative max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-semibold mb-4"
            >
              <Flame className="w-3.5 h-3.5" />
              Anime streaming, reimagined
            </motion.div>

            <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight mb-4">
              <span className="gradient-accent">Ani</span>
              <span>Stream</span>
            </h1>

            <p className="text-muted-foreground text-base sm:text-lg mb-8 leading-relaxed">
              Discover, watch, and earn credits. Your anime universe awaits —
              stream thousands of episodes, earn XP, and level up your journey.
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              {token ? (
                <Link to="/search" data-ocid="home.hero_browse_button">
                  <Button
                    size="lg"
                    className="gap-2 bg-primary hover:bg-primary/90 shadow-glow font-semibold"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Browse Anime
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register" data-ocid="home.hero_signup_button">
                    <Button
                      size="lg"
                      className="gap-2 bg-primary hover:bg-primary/90 shadow-glow font-semibold"
                    >
                      Get Started Free
                    </Button>
                  </Link>
                  <Link to="/login" data-ocid="home.hero_login_button">
                    <Button
                      size="lg"
                      variant="outline"
                      className="gap-2 border-border/60 hover:bg-card"
                    >
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-12">
        {/* Content + Sidebar layout */}
        <div className="flex gap-8 items-start">
          <div className="flex-1 min-w-0 space-y-12">
            {/* Featured banner */}
            {featuredVideo && <FeaturedBanner video={featuredVideo} />}
            {loadingTrending && !featuredVideo && (
              <Skeleton className="w-full h-48 sm:h-64 rounded-2xl" />
            )}

            {/* Trending row */}
            <section data-ocid="home.trending_section">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-400" />
                  <h2 className="font-display font-bold text-xl">
                    Trending Now
                  </h2>
                </div>
                <Link
                  to="/search"
                  data-ocid="home.trending_see_all"
                  className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium"
                >
                  See All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              {loadingTrending ? (
                <RowSkeleton />
              ) : (
                <ScrollRow>
                  {(trending ?? []).map((v, i) => (
                    <VideoRowItem key={String(v.id)} video={v} index={i} />
                  ))}
                </ScrollRow>
              )}
            </section>

            {/* New Releases row */}
            <section
              className="bg-muted/20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-8 rounded-2xl"
              data-ocid="home.new_releases_section"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-accent" />
                  <h2 className="font-display font-bold text-xl">
                    New Releases
                  </h2>
                </div>
                <Link
                  to="/search"
                  data-ocid="home.new_releases_see_all"
                  className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium"
                >
                  See All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              {loadingNewest ? (
                <RowSkeleton />
              ) : (
                <ScrollRow>
                  {(newest ?? []).map((v, i) => (
                    <VideoRowItem key={String(v.id)} video={v} index={i} />
                  ))}
                </ScrollRow>
              )}
            </section>

            {/* Genre section */}
            <section data-ocid="home.genre_section">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h2 className="font-display font-bold text-xl">By Genre</h2>
                </div>
                <Link
                  to="/search"
                  data-ocid="home.genre_see_all"
                  className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium"
                >
                  See All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Genre tabs */}
              <div
                className="flex gap-2 mb-5 overflow-x-auto pb-1"
                style={{ scrollbarWidth: "none" }}
              >
                {GENRE_TABS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    data-ocid="home.genre.tab"
                    onClick={() => setActiveGenre(g.label)}
                    className={`shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-smooth ${
                      activeGenre === g.label
                        ? "bg-primary text-primary-foreground border-primary shadow-glow"
                        : "border-border/60 bg-card hover:bg-primary/10 hover:border-primary/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g.icon}
                    {g.label}
                  </button>
                ))}
              </div>

              {loadingGenre ? (
                <RowSkeleton />
              ) : (
                <ScrollRow>
                  {(genreVideos ?? []).map((v, i) => (
                    <VideoRowItem key={String(v.id)} video={v} index={i} />
                  ))}
                </ScrollRow>
              )}

              {!loadingGenre && genreVideos?.length === 0 && (
                <motion.div
                  data-ocid="home.genre_empty_state"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground"
                >
                  <Sparkles className="w-12 h-12 mb-3 opacity-25" />
                  <p className="font-medium">No {activeGenre} anime yet</p>
                  <p className="text-sm mt-1">Check back soon!</p>
                </motion.div>
              )}
            </section>
          </div>

          {/* Gamification sidebar — only when logged in */}
          {token && <GamificationPanel />}
        </div>
      </div>
    </div>
  );
}
