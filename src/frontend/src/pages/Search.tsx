import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  Clock,
  Search as SearchIcon,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiGetVideos, apiSearchVideos } from "../api";
import { VideoCard } from "../components/VideoCard";
import type { SortBy } from "../types";

// ── Constants ─────────────────────────────────────────────────────────────────

const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Slice of Life",
  "Horror",
  "Fantasy",
  "Romance",
  "Sci-Fi",
] as const;

const SORT_OPTIONS: { value: SortBy; label: string; icon: React.ReactNode }[] =
  [
    {
      value: "trending",
      label: "Trending",
      icon: <TrendingUp className="w-3.5 h-3.5" />,
    },
    {
      value: "newest",
      label: "Newest",
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    {
      value: "topRated",
      label: "Top Rated",
      icon: <Star className="w-3.5 h-3.5" />,
    },
  ];

// ── Types ─────────────────────────────────────────────────────────────────────

interface SearchParams {
  q?: string;
  genre?: string;
  sortBy?: SortBy;
}

// ── Skeleton grid ─────────────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div
      data-ocid="search.loading_state"
      className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4"
    >
      {Array.from({ length: 12 }, (_, i) => `sk-${i}`).map((key) => (
        <div key={key} className="space-y-2.5">
          <Skeleton className="aspect-video rounded-xl bg-muted/60 animate-pulse" />
          <Skeleton className="h-4 w-3/4 bg-muted/60" />
          <Skeleton className="h-3 w-1/2 bg-muted/40" />
        </div>
      ))}
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────

function EmptyState({ query }: { query: string }) {
  return (
    <motion.div
      data-ocid="search.empty_state"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center py-24 text-center"
    >
      {/* Anime-styled decorative ring */}
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 border border-primary/20 flex items-center justify-center">
          <SearchIcon className="w-10 h-10 text-primary/40" />
        </div>
        <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-accent/70" />
        </div>
      </div>

      <h3 className="font-display font-bold text-xl text-foreground mb-2">
        {query ? "No results found…" : "Start your search"}
      </h3>
      <p className="text-muted-foreground text-sm max-w-xs">
        {query
          ? `Nothing matched "${query}". Try different keywords, or clear genre filters.`
          : "Search by title, genre, or creator. Use filters to narrow results."}
      </p>

      {query && (
        <div className="mt-4 flex flex-wrap gap-2 justify-center">
          {["Action", "Fantasy", "Romance"].map((g) => (
            <span
              key={g}
              className="px-3 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20 cursor-default"
            >
              {g}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Search() {
  const rawParams = useSearch({ strict: false }) as SearchParams;
  const navigate = useNavigate();

  // Controlled local state — URL is the source of truth on mount
  const [inputValue, setInputValue] = useState(rawParams.q ?? "");
  const [activeGenres, setActiveGenres] = useState<string[]>(
    rawParams.genre ? rawParams.genre.split(",").filter(Boolean) : [],
  );
  const [sortBy, setSortBy] = useState<SortBy>(rawParams.sortBy ?? "trending");
  const [showFilters, setShowFilters] = useState(false);

  // Track debounce timer
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Committed query — what's actually sent to the API
  const [committedQuery, setCommittedQuery] = useState(rawParams.q ?? "");

  // Sync URL → local state when URL changes externally (back/forward)
  useEffect(() => {
    setInputValue(rawParams.q ?? "");
    setCommittedQuery(rawParams.q ?? "");
    setActiveGenres(
      rawParams.genre ? rawParams.genre.split(",").filter(Boolean) : [],
    );
    setSortBy(rawParams.sortBy ?? "trending");
  }, [rawParams.q, rawParams.genre, rawParams.sortBy]);

  // Push all current filter state to URL
  const pushUrl = useCallback(
    (q: string, genres: string[], sort: SortBy) => {
      const params: Record<string, string> = {};
      if (q) params.q = q;
      if (genres.length) params.genre = genres.join(",");
      if (sort !== "trending") params.sortBy = sort;
      navigate({ to: "/search", search: params });
    },
    [navigate],
  );

  // Debounced input handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setCommittedQuery(val.trim());
      pushUrl(val.trim(), activeGenres, sortBy);
    }, 500);
  };

  // Immediate form submit (Enter key)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = inputValue.trim();
    setCommittedQuery(trimmed);
    pushUrl(trimmed, activeGenres, sortBy);
  };

  // Genre checkbox toggle
  const toggleGenre = (genre: string) => {
    const next = activeGenres.includes(genre)
      ? activeGenres.filter((g) => g !== genre)
      : [...activeGenres, genre];
    setActiveGenres(next);
    pushUrl(committedQuery, next, sortBy);
  };

  // Sort change
  const handleSortChange = (newSort: SortBy) => {
    setSortBy(newSort);
    pushUrl(committedQuery, activeGenres, newSort);
  };

  // Clear all filters
  const clearFilters = () => {
    setActiveGenres([]);
    setSortBy("trending");
    pushUrl(committedQuery, [], "trending");
  };

  const hasActiveFilters = activeGenres.length > 0 || sortBy !== "trending";

  // ── Data fetching ────────────────────────────────────────────────────────────

  // Use the first genre for single-genre API filter (API takes single genre)
  const primaryGenre = activeGenres.length === 1 ? activeGenres[0] : null;

  const { data: results, isLoading } = useQuery({
    queryKey: ["search", committedQuery, activeGenres.join(","), sortBy],
    queryFn: async () => {
      if (committedQuery.trim()) {
        const res = await apiSearchVideos(
          committedQuery.trim(),
          primaryGenre,
          sortBy,
        );
        // Client-side filter for multi-genre selection
        if (activeGenres.length > 1) {
          return res.filter((v) => activeGenres.includes(v.genre));
        }
        return res;
      }
      const res = await apiGetVideos(primaryGenre, sortBy, 48, 0);
      if (activeGenres.length > 1) {
        return res.filter((v) => activeGenres.includes(v.genre));
      }
      return res;
    },
    staleTime: 10_000,
  });

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      {/* Search hero bar */}
      <div className="bg-card border-b border-border/50 sticky top-0 z-20 shadow-sm backdrop-blur-sm bg-card/95">
        <div className="max-w-screen-xl mx-auto px-4 py-4 space-y-3">
          {/* Search input row */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-3"
            data-ocid="search.form"
          >
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                data-ocid="search.search_input"
                value={inputValue}
                onChange={handleInputChange}
                placeholder="Search anime, genres, creators…"
                className="pl-10 pr-4 h-11 bg-background border-border/70 focus:border-primary focus:ring-primary/20 text-sm placeholder:text-muted-foreground/60 rounded-xl"
                autoFocus
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue("");
                    setCommittedQuery("");
                    pushUrl("", activeGenres, sortBy);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-ocid="search.filter_toggle"
              onClick={() => setShowFilters((p) => !p)}
              className={`h-11 px-4 gap-2 rounded-xl border-border/70 text-sm transition-smooth ${
                showFilters || hasActiveFilters
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {hasActiveFilters && (
                <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                  {activeGenres.length + (sortBy !== "trending" ? 1 : 0)}
                </span>
              )}
            </Button>
          </form>

          {/* Sort pills row — always visible */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground font-medium mr-1 hidden sm:block">
              Sort:
            </span>
            {SORT_OPTIONS.map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                data-ocid={`search.sort.${value}`}
                onClick={() => handleSortChange(value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-smooth ${
                  sortBy === value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          {/* Expandable filter panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                key="filters"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="pt-2 pb-1 border-t border-border/40">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Genre
                    </span>
                    {activeGenres.length > 0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        data-ocid="search.clear_filters"
                        className="text-xs text-primary hover:text-primary/80 transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div
                    className="flex flex-wrap gap-2"
                    data-ocid="search.genre_filters"
                  >
                    {GENRES.map((genre) => {
                      const active = activeGenres.includes(genre);
                      return (
                        <button
                          key={genre}
                          type="button"
                          data-ocid={`search.genre.${genre.toLowerCase().replace(/\s+/g, "_")}`}
                          onClick={() => toggleGenre(genre)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-smooth ${
                            active
                              ? "bg-primary/15 border-primary/50 text-primary"
                              : "bg-secondary/40 border-border/50 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                          }`}
                        >
                          {genre}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Results area */}
      <div className="max-w-screen-xl mx-auto px-4 py-6 space-y-5">
        {/* Active filter chips */}
        {activeGenres.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-wrap gap-2 items-center"
          >
            <span className="text-xs text-muted-foreground">Active:</span>
            {activeGenres.map((g) => (
              <Badge
                key={g}
                variant="secondary"
                data-ocid={`search.active_genre.${g.toLowerCase().replace(/\s+/g, "_")}`}
                className="gap-1.5 pr-1.5 bg-primary/10 text-primary border border-primary/20 cursor-pointer hover:bg-primary/20 transition-smooth"
                onClick={() => toggleGenre(g)}
              >
                {g}
                <X className="w-3 h-3" />
              </Badge>
            ))}
          </motion.div>
        )}

        {/* Results summary */}
        <div className="flex items-center justify-between min-h-[1.5rem]">
          {!isLoading && results !== undefined && (
            <motion.p
              key={`${committedQuery}-${results.length}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm text-muted-foreground"
              data-ocid="search.results_summary"
            >
              {committedQuery ? (
                <>
                  <span className="text-foreground font-medium">
                    {results.length}
                  </span>{" "}
                  result{results.length !== 1 ? "s" : ""} for{" "}
                  <span className="text-primary font-medium">
                    &ldquo;{committedQuery}&rdquo;
                  </span>
                </>
              ) : (
                <>
                  Showing{" "}
                  <span className="text-foreground font-medium">
                    {results.length}
                  </span>{" "}
                  {activeGenres.length ? `${activeGenres.join(", ")} ` : ""}
                  anime
                </>
              )}
            </motion.p>
          )}
        </div>

        {/* Grid / states */}
        {isLoading ? (
          <SkeletonGrid />
        ) : !results?.length ? (
          <EmptyState query={committedQuery} />
        ) : (
          <motion.div
            key={`${committedQuery}-${activeGenres.join(",")}-${sortBy}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-4"
            data-ocid="search.results_list"
          >
            {results.map((v, i) => (
              <VideoCard key={String(v.id)} video={v} index={i} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
