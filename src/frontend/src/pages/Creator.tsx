import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart2,
  Coins,
  Film,
  Play,
  Plus,
  Star,
  ThumbsUp,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  apiDeleteVideo,
  apiGetCreatorVideos,
  apiGetTransactionHistory,
  apiGetUserLevel,
} from "../api";
import { useAuthStore } from "../store";
import type { CreditTransaction, Video } from "../types";

// ── Stat card ──────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  index: number;
  accentClass?: string;
}

function StatCard({
  label,
  value,
  icon: Icon,
  index,
  accentClass = "text-primary",
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4 }}
      data-ocid={`creator.stat.item.${index + 1}`}
      className="bg-card border border-border/60 rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
          {label}
        </span>
        <div
          className={`w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center ${accentClass}`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-display font-bold">{value}</p>
    </motion.div>
  );
}

// ── Transaction row ────────────────────────────────────────────────────────────
function TransactionRow({
  tx,
  index,
}: { tx: CreditTransaction; index: number }) {
  const isPositive = Number(tx.amount) > 0;
  return (
    <div
      data-ocid={`creator.transaction.item.${index + 1}`}
      className="flex items-center justify-between py-2.5 border-b border-border/40 last:border-0"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium truncate">{tx.reason}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(Number(tx.createdAt) / 1_000_000).toLocaleDateString()}
        </p>
      </div>
      <span
        className={`text-sm font-bold ml-4 shrink-0 ${isPositive ? "text-emerald-400" : "text-destructive"}`}
      >
        {isPositive ? "+" : ""}
        {Number(tx.amount).toLocaleString()} ₢
      </span>
    </div>
  );
}

// ── Video table row ────────────────────────────────────────────────────────────
interface VideoRowProps {
  video: Video;
  index: number;
  onDelete: (id: bigint) => void;
  isDeleting: boolean;
}

function VideoRow({ video, index, onDelete, isDeleting }: VideoRowProps) {
  return (
    <tr
      data-ocid={`creator.video.item.${index + 1}`}
      className="border-b border-border/40 hover:bg-muted/30 transition-colors"
    >
      <td className="py-3 px-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-16 h-10 rounded-md overflow-hidden shrink-0 bg-muted">
            {video.thumbnailUrl ? (
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Film className="w-4 h-4 text-muted-foreground/40" />
              </div>
            )}
          </div>
          <span className="text-sm font-medium truncate max-w-[160px]">
            {video.title}
          </span>
        </div>
      </td>
      <td className="py-3 px-3 hidden sm:table-cell">
        <Badge variant="secondary" className="text-xs">
          {video.genre}
        </Badge>
      </td>
      <td className="py-3 px-3 text-right text-sm text-muted-foreground hidden md:table-cell">
        {Number(video.viewCount).toLocaleString()}
      </td>
      <td className="py-3 px-3 text-right text-sm text-muted-foreground hidden md:table-cell">
        {Number(video.likeCount).toLocaleString()}
      </td>
      <td className="py-3 px-3 text-right text-sm text-muted-foreground hidden lg:table-cell">
        {new Date(Number(video.uploadedAt) / 1_000_000).toLocaleDateString()}
      </td>
      <td className="py-3 px-3 text-right">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              data-ocid={`creator.video.delete_button.${index + 1}`}
              variant="ghost"
              size="sm"
              disabled={isDeleting}
              className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
              aria-label="Delete video"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent data-ocid="creator.delete_video.dialog">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Video</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete{" "}
                <strong className="text-foreground">"{video.title}"</strong>?
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-ocid="creator.delete_video.cancel_button">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                data-ocid="creator.delete_video.confirm_button"
                onClick={() => onDelete(video.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </td>
    </tr>
  );
}

// ── Credit chart ───────────────────────────────────────────────────────────────
function CreditBreakdownChart({
  transactions,
}: { transactions: CreditTransaction[] }) {
  const sourceMap: Record<string, number> = {
    Uploads: 0,
    Views: 0,
    Likes: 0,
    Comments: 0,
    "Daily Login": 0,
    Other: 0,
  };

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (amount <= 0) continue;
    const reason = tx.reason.toLowerCase();
    if (reason.includes("upload")) sourceMap.Uploads += amount;
    else if (reason.includes("view")) sourceMap.Views += amount;
    else if (reason.includes("like")) sourceMap.Likes += amount;
    else if (reason.includes("comment")) sourceMap.Comments += amount;
    else if (reason.includes("login") || reason.includes("streak"))
      sourceMap["Daily Login"] += amount;
    else sourceMap.Other += amount;
  }

  const data = Object.entries(sourceMap)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  const COLORS = [
    "oklch(var(--chart-1))",
    "oklch(var(--chart-2))",
    "oklch(var(--chart-3))",
    "oklch(var(--chart-4))",
    "oklch(var(--chart-5))",
    "oklch(0.6 0.12 240)",
  ];

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
        No earnings data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="oklch(var(--border))"
          opacity={0.4}
        />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: "oklch(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "oklch(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{
            background: "oklch(var(--popover))",
            border: "1px solid oklch(var(--border))",
            borderRadius: "0.5rem",
            color: "oklch(var(--foreground))",
          }}
          cursor={{ fill: "oklch(var(--muted))", opacity: 0.5 }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Leaderboard ────────────────────────────────────────────────────────────────
interface LeaderEntry {
  rank: number;
  username: string;
  views: number;
  uploads: number;
}

function LeaderboardSection({ videos }: { videos: Video[] }) {
  // Build leaderboard from videos by aggregating per creatorId
  const creatorMap = new Map<
    string,
    { views: number; uploads: number; username: string }
  >();
  for (const v of videos) {
    const key = String(v.creatorId);
    const existing = creatorMap.get(key) ?? {
      views: 0,
      uploads: 0,
      username: `Creator #${key.slice(-4)}`,
    };
    creatorMap.set(key, {
      views: existing.views + Number(v.viewCount),
      uploads: existing.uploads + 1,
      username: existing.username,
    });
  }

  const entries: LeaderEntry[] = Array.from(creatorMap.entries())
    .map(([, v], i) => ({ rank: i + 1, ...v }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  const maxViews = Math.max(...entries.map((e) => e.views), 1);
  const RANK_COLORS = ["text-yellow-400", "text-slate-300", "text-amber-600"];

  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        No data yet
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry, i) => (
        <div
          key={entry.rank}
          data-ocid={`creator.leaderboard.item.${i + 1}`}
          className="flex items-center gap-3"
        >
          <span
            className={`text-sm font-bold w-5 shrink-0 text-center ${RANK_COLORS[i] ?? "text-muted-foreground"}`}
          >
            {entry.rank}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1 gap-2">
              <span className="text-sm font-medium truncate">
                {entry.username}
              </span>
              <span className="text-xs text-muted-foreground shrink-0">
                {entry.views.toLocaleString()} views
              </span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${(entry.views / maxViews) * 100}%` }}
                transition={{ delay: i * 0.05, duration: 0.6 }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function Creator() {
  const { user, token } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: videos, isLoading: videosLoading } = useQuery({
    queryKey: ["creator-videos", user?.id],
    queryFn: () => apiGetCreatorVideos(user!.id),
    enabled: !!user && !!token,
  });

  const { data: level } = useQuery({
    queryKey: ["user-level", token],
    queryFn: () => apiGetUserLevel(token!),
    enabled: !!token,
  });

  const { data: transactions, isLoading: txLoading } = useQuery({
    queryKey: ["transactions", token],
    queryFn: () => apiGetTransactionHistory(token!),
    enabled: !!token,
  });

  const deleteMutation = useMutation({
    mutationFn: (videoId: bigint) => apiDeleteVideo(token!, videoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["creator-videos"] });
    },
  });

  if (!token) {
    return (
      <div
        className="max-w-lg mx-auto px-4 py-20 text-center"
        data-ocid="creator.auth_required"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
          <Star className="w-8 h-8 text-primary" />
        </div>
        <h1 className="font-display text-2xl font-bold mb-2">Creator Studio</h1>
        <p className="text-muted-foreground mb-6">
          Sign in to access your creator dashboard
        </p>
        <Button
          data-ocid="creator.signin_button"
          onClick={() => navigate({ to: "/login" })}
        >
          Sign in
        </Button>
      </div>
    );
  }

  const totalViews =
    videos?.reduce((acc, v) => acc + Number(v.viewCount), 0) ?? 0;
  const totalLikes =
    videos?.reduce((acc, v) => acc + Number(v.likeCount), 0) ?? 0;
  const totalCreditsEarned =
    transactions
      ?.filter((t) => Number(t.amount) > 0)
      .reduce((acc, t) => acc + Number(t.amount), 0) ?? 0;

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Creator Studio</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your content and track your performance
          </p>
        </div>
        <Link to="/creator/upload">
          <Button data-ocid="creator.upload_button" className="gap-2">
            <Plus className="w-4 h-4" /> Upload New Video
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Videos"
          value={videos?.length ?? 0}
          icon={Film}
          index={0}
        />
        <StatCard
          label="Total Views"
          value={totalViews.toLocaleString()}
          icon={Play}
          index={1}
        />
        <StatCard
          label="Total Likes"
          value={totalLikes.toLocaleString()}
          icon={ThumbsUp}
          index={2}
          accentClass="text-accent"
        />
        <StatCard
          label="Credits Earned"
          value={`${totalCreditsEarned.toLocaleString()} ₢`}
          icon={Coins}
          index={3}
          accentClass="text-yellow-400"
        />
      </div>
      {/* Level badge */}
      {level && (
        <div className="flex items-center gap-3 bg-card border border-border/60 rounded-xl px-4 py-2.5 w-fit">
          <Star className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-medium">
            Level <strong>{Number(level.level)}</strong>
          </span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-sm text-muted-foreground">
            {Number(level.xp).toLocaleString()} XP
          </span>
          {level.badges.length > 0 && (
            <div className="flex gap-1 ml-1">
              {level.badges.slice(0, 3).map((b) => (
                <Badge key={b} variant="secondary" className="text-xs py-0">
                  {b}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Credit breakdown */}
        <Card className="p-5 bg-card border-border/60">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="w-4 h-4 text-primary" />
            <h2 className="font-display font-semibold text-sm">
              Credits by Source
            </h2>
          </div>
          {txLoading ? (
            <Skeleton className="h-[180px] w-full rounded-lg" />
          ) : (
            <CreditBreakdownChart transactions={transactions ?? []} />
          )}
        </Card>

        {/* Leaderboard */}
        <Card className="p-5 bg-card border-border/60">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="font-display font-semibold text-sm">
              Top Creators by Views
            </h2>
          </div>
          {videosLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }, (_, i) => `s${i}`).map((k) => (
                <Skeleton key={k} className="h-8 w-full rounded-md" />
              ))}
            </div>
          ) : (
            <LeaderboardSection videos={videos ?? []} />
          )}
        </Card>
      </div>

      {/* Videos table */}
      <div>
        <h2 className="font-display font-semibold text-lg mb-4">My Videos</h2>
        {videosLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, i) => `sk-${i}`).map((k) => (
              <Skeleton key={k} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : !videos?.length ? (
          <div
            data-ocid="creator.videos_empty_state"
            className="flex flex-col items-center py-14 text-center border border-dashed border-border/60 rounded-2xl bg-card/30"
          >
            <Film className="w-12 h-12 text-muted-foreground/20 mb-4" />
            <p className="font-display font-semibold text-lg mb-1">
              No videos yet
            </p>
            <p className="text-sm text-muted-foreground mb-5 max-w-xs">
              Upload your first video to start earning credits and building your
              audience
            </p>
            <Link to="/creator/upload">
              <Button
                data-ocid="creator.videos_empty_state.upload_button"
                size="sm"
                variant="outline"
                className="gap-2"
              >
                <Plus className="w-3.5 h-3.5" /> Upload your first video
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-card border border-border/60 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/20">
                    <th className="text-left py-3 px-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">
                      Video
                    </th>
                    <th className="text-left py-3 px-3 font-medium text-muted-foreground text-xs uppercase tracking-wider hidden sm:table-cell">
                      Genre
                    </th>
                    <th className="text-right py-3 px-3 font-medium text-muted-foreground text-xs uppercase tracking-wider hidden md:table-cell">
                      Views
                    </th>
                    <th className="text-right py-3 px-3 font-medium text-muted-foreground text-xs uppercase tracking-wider hidden md:table-cell">
                      Likes
                    </th>
                    <th className="text-right py-3 px-3 font-medium text-muted-foreground text-xs uppercase tracking-wider hidden lg:table-cell">
                      Uploaded
                    </th>
                    <th className="py-3 px-3" />
                  </tr>
                </thead>
                <tbody>
                  {videos.map((v, i) => (
                    <VideoRow
                      key={String(v.id)}
                      video={v}
                      index={i}
                      onDelete={(id) => deleteMutation.mutate(id)}
                      isDeleting={deleteMutation.isPending}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Transaction history */}
      <div>
        <h2 className="font-display font-semibold text-lg mb-4">
          Recent Transactions
        </h2>
        <Card className="bg-card border-border/60 p-5">
          {txLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => `t${i}`).map((k) => (
                <Skeleton key={k} className="h-10 w-full rounded-md" />
              ))}
            </div>
          ) : !transactions?.length ? (
            <div
              data-ocid="creator.transactions_empty_state"
              className="text-center py-6 text-muted-foreground text-sm"
            >
              No transactions yet — start uploading to earn credits!
            </div>
          ) : (
            <div>
              {transactions.slice(0, 10).map((tx, i) => (
                <TransactionRow key={String(tx.id)} tx={tx} index={i} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
