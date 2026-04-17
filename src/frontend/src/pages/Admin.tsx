import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Eye,
  Film,
  Search,
  Shield,
  Trash2,
  TrendingUp,
  UserCog,
  UserX,
  Users,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import Layout from "../Layout";
import {
  apiAdminAdjustCredits,
  apiAdminDeleteUser,
  apiAdminDeleteVideo,
  apiBanUser,
  apiGetActionLog,
  apiGetAllUsers,
  apiGetAnalytics,
  apiGetVideos,
  apiUnbanUser,
} from "../api";
import { Variant_admin_user } from "../backend";
import { useAuthStore } from "../store";
import type { User, Video } from "../types";

// ── Confirmation dialog helper ─────────────────────────────────────────────────
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  destructive?: boolean;
}

function ConfirmDialog({
  open,
  title,
  description,
  onConfirm,
  onCancel,
  loading,
  destructive = true,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent data-ocid="admin.confirm_dialog" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            data-ocid="admin.cancel_button"
            variant="ghost"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            data-ocid="admin.confirm_button"
            variant={destructive ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing…" : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Metric card ────────────────────────────────────────────────────────────────
interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  ocid: string;
  delay: number;
}

function MetricCard({ icon, label, value, ocid, delay }: MetricCardProps) {
  return (
    <motion.div
      data-ocid={ocid}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-card border border-border/60 rounded-2xl p-5 flex items-start gap-4"
    >
      <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
        <p className="font-display font-bold text-2xl leading-none">{value}</p>
      </div>
    </motion.div>
  );
}

// ── Users tab ──────────────────────────────────────────────────────────────────
interface UsersTabProps {
  token: string;
}

function UsersTab({ token }: UsersTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [creditInputs, setCreditInputs] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin-users", search],
    queryFn: () => apiGetAllUsers(token, search || undefined),
    enabled: !!token,
  });

  const banMutation = useMutation({
    mutationFn: ({ userId, ban }: { userId: bigint; ban: boolean }) =>
      ban ? apiBanUser(token, userId) : apiUnbanUser(token, userId),
    onSuccess: (_, { ban }) => {
      toast.success(ban ? "User banned" : "User unbanned");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Action failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: bigint) => apiAdminDeleteUser(token, userId),
    onSuccess: () => {
      toast.success("User deleted");
      setConfirmDelete(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Delete failed"),
  });

  const adjustCreditsMutation = useMutation({
    mutationFn: ({ userId, amount }: { userId: bigint; amount: bigint }) =>
      apiAdminAdjustCredits(token, userId, amount),
    onSuccess: (_, { amount }) => {
      toast.success(
        `Credits ${amount >= 0n ? "added" : "deducted"} successfully`,
      );
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Adjust failed"),
  });

  const handleAdjustCredits = (userId: bigint, key: string) => {
    const raw = creditInputs[key] ?? "";
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed === 0) {
      toast.error(
        "Enter a non-zero integer (positive to add, negative to deduct)",
      );
      return;
    }
    adjustCreditsMutation.mutate({ userId, amount: BigInt(parsed) });
    setCreditInputs((prev) => ({ ...prev, [key]: "" }));
  };

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          data-ocid="admin.user_search_input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by username…"
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {["a", "b", "c", "d", "e", "f"].map((k) => (
            <Skeleton key={`skel-u-${k}`} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : !users?.length ? (
        <div
          data-ocid="admin.users.empty_state"
          className="text-center py-16 text-muted-foreground"
        >
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No users found</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[1fr_80px_100px_100px_180px_100px] items-center gap-4 px-4 py-2.5 bg-muted/40 border-b border-border/60 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            <span>User</span>
            <span>Role</span>
            <span>Status</span>
            <span className="text-right">Age</span>
            <span>Adjust Credits</span>
            <span className="text-right">Actions</span>
          </div>

          {users.map((u, i) => {
            const key = String(u.id);
            const isAdminUser = u.role === Variant_admin_user.admin;
            return (
              <motion.div
                key={key}
                data-ocid={`admin.user.item.${i + 1}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.025 }}
                className={`grid md:grid-cols-[1fr_80px_100px_100px_180px_100px] items-center gap-4 px-4 py-3.5 border-b border-border/40 last:border-0 transition-colors hover:bg-muted/20 ${i % 2 === 0 ? "" : "bg-muted/5"}`}
              >
                {/* Username + avatar */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-primary-foreground"
                    style={{
                      background: u.profileColor || "oklch(0.63 0.25 280)",
                    }}
                  >
                    {u.username[0]?.toUpperCase()}
                  </div>
                  <span className="font-medium text-sm truncate">
                    {u.username}
                  </span>
                </div>

                {/* Role */}
                <div>
                  {isAdminUser ? (
                    <Badge className="text-[10px] h-5 px-1.5 bg-primary/20 text-primary border-primary/30">
                      Admin
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 px-1.5 text-muted-foreground"
                    >
                      User
                    </Badge>
                  )}
                </div>

                {/* Status */}
                <div>
                  {u.isBanned ? (
                    <Badge
                      variant="destructive"
                      className="text-[10px] h-5 px-1.5"
                    >
                      Banned
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 px-1.5 text-green-400 border-green-500/30 bg-green-500/10"
                    >
                      Active
                    </Badge>
                  )}
                </div>

                {/* Age */}
                <div className="text-sm text-muted-foreground text-right md:text-left">
                  {Number(u.age)}
                </div>

                {/* Adjust credits */}
                <div className="flex items-center gap-2">
                  <Input
                    data-ocid={`admin.credits_input.${i + 1}`}
                    type="number"
                    placeholder="±amount"
                    value={creditInputs[key] ?? ""}
                    onChange={(e) =>
                      setCreditInputs((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    className="h-7 text-xs w-24"
                  />
                  <Button
                    data-ocid={`admin.adjust_credits_button.${i + 1}`}
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs px-2.5"
                    onClick={() => handleAdjustCredits(u.id, key)}
                    disabled={adjustCreditsMutation.isPending}
                  >
                    Save
                  </Button>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 justify-end">
                  <Button
                    data-ocid={`admin.ban_button.${i + 1}`}
                    variant="ghost"
                    size="icon"
                    className={`h-7 w-7 ${u.isBanned ? "text-green-400 hover:text-green-300" : "text-yellow-400 hover:text-yellow-300"}`}
                    title={u.isBanned ? "Unban user" : "Ban user"}
                    onClick={() =>
                      banMutation.mutate({ userId: u.id, ban: !u.isBanned })
                    }
                    disabled={banMutation.isPending}
                  >
                    <UserX className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    data-ocid={`admin.delete_button.${i + 1}`}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive/80"
                    title="Delete user"
                    onClick={() => setConfirmDelete(u)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete User"
        description={`Permanently delete "${confirmDelete?.username}"? This action cannot be undone.`}
        onConfirm={() =>
          confirmDelete && deleteMutation.mutate(confirmDelete.id)
        }
        onCancel={() => setConfirmDelete(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}

// ── Videos tab ─────────────────────────────────────────────────────────────────
interface VideosTabProps {
  token: string;
}

function VideosTab({ token }: VideosTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Video | null>(null);

  const { data: allVideos, isLoading } = useQuery({
    queryKey: ["admin-videos"],
    queryFn: () => apiGetVideos(null, "newest", 100, 0),
    enabled: !!token,
  });

  const filtered = allVideos?.filter(
    (v) =>
      !search.trim() || v.title.toLowerCase().includes(search.toLowerCase()),
  );

  const deleteMutation = useMutation({
    mutationFn: (videoId: bigint) => apiAdminDeleteVideo(token, videoId),
    onSuccess: () => {
      toast.success("Video deleted");
      setConfirmDelete(null);
      queryClient.invalidateQueries({ queryKey: ["admin-videos"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Delete failed"),
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          data-ocid="admin.video_search_input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title…"
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {["a", "b", "c", "d", "e"].map((k) => (
            <Skeleton key={`skel-v-${k}`} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : !filtered?.length ? (
        <div
          data-ocid="admin.videos.empty_state"
          className="text-center py-16 text-muted-foreground"
        >
          <Film className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No videos found</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[2fr_1fr_80px_80px_80px_100px] items-center gap-4 px-4 py-2.5 bg-muted/40 border-b border-border/60 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            <span>Video</span>
            <span>Creator ID</span>
            <span>Genre</span>
            <span className="text-right">Views</span>
            <span className="text-right">Likes</span>
            <span className="text-right">Actions</span>
          </div>

          {filtered?.map((v, i) => (
            <motion.div
              key={String(v.id)}
              data-ocid={`admin.video.item.${i + 1}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.025 }}
              className={`grid md:grid-cols-[2fr_1fr_80px_80px_80px_100px] items-center gap-4 px-4 py-3 border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors ${i % 2 === 0 ? "" : "bg-muted/5"}`}
            >
              {/* Thumbnail + title */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-8 rounded-md overflow-hidden shrink-0 bg-muted">
                  {v.thumbnailUrl ? (
                    <img
                      src={v.thumbnailUrl}
                      alt={v.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Film className="w-3.5 h-3.5 text-muted-foreground/40" />
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium truncate">{v.title}</span>
              </div>

              {/* Creator ID */}
              <div className="text-xs text-muted-foreground font-mono truncate">
                #{String(v.creatorId)}
              </div>

              {/* Genre */}
              <div>
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 px-1.5 capitalize"
                >
                  {v.genre}
                </Badge>
              </div>

              {/* Views */}
              <div className="text-sm text-right font-mono">
                {Number(v.viewCount).toLocaleString()}
              </div>

              {/* Likes */}
              <div className="text-sm text-right font-mono">
                {Number(v.likeCount).toLocaleString()}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 justify-end">
                <Link to="/video/$id" params={{ id: String(v.id) }}>
                  <Button
                    data-ocid={`admin.view_video_button.${i + 1}`}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-primary hover:text-primary/80"
                    title="View video"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                </Link>
                <Button
                  data-ocid={`admin.delete_video_button.${i + 1}`}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive/80"
                  title="Delete video"
                  onClick={() => setConfirmDelete(v)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Video"
        description={`Permanently delete "${confirmDelete?.title}"? This cannot be undone.`}
        onConfirm={() =>
          confirmDelete && deleteMutation.mutate(confirmDelete.id)
        }
        onCancel={() => setConfirmDelete(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}

// ── Analytics tab ──────────────────────────────────────────────────────────────
interface AnalyticsTabProps {
  token: string;
}

function AnalyticsTab({ token }: AnalyticsTabProps) {
  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: () => apiGetAnalytics(token),
    enabled: !!token,
  });

  const { data: actionLog, isLoading: loadingLog } = useQuery({
    queryKey: ["admin-action-log"],
    queryFn: () => apiGetActionLog(token),
    enabled: !!token,
  });

  const chartData =
    analytics?.topVideos.slice(0, 5).map((v) => ({
      name: v.title.length > 18 ? `${v.title.slice(0, 16)}…` : v.title,
      views: Number(v.viewCount),
    })) ?? [];

  const metrics = analytics
    ? [
        {
          icon: <Users className="w-5 h-5 text-primary" />,
          label: "Total Users",
          value: Number(analytics.totalUsers).toLocaleString(),
          ocid: "admin.metric.users",
        },
        {
          icon: <Film className="w-5 h-5 text-accent" />,
          label: "Total Videos",
          value: Number(analytics.totalVideos).toLocaleString(),
          ocid: "admin.metric.videos",
        },
        {
          icon: <Eye className="w-5 h-5 text-green-400" />,
          label: "Total Views",
          value: Number(analytics.totalViews).toLocaleString(),
          ocid: "admin.metric.views",
        },
        {
          icon: <TrendingUp className="w-5 h-5 text-yellow-400" />,
          label: "Top Videos",
          value: analytics.topVideos.length,
          ocid: "admin.metric.top_videos",
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Metric cards */}
      {loadingAnalytics ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {["a", "b", "c", "d"].map((k) => (
            <Skeleton key={`skel-m-${k}`} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((m, i) => (
            <MetricCard key={m.ocid} {...m} delay={i * 0.07} />
          ))}
        </div>
      )}

      {/* Bar chart: top 5 videos */}
      {analytics && chartData.length > 0 && (
        <motion.div
          data-ocid="admin.top_videos_chart"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card border border-border/60 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="w-4 h-4 text-primary" />
            <h3 className="font-display font-semibold text-sm">
              Top 5 Videos by View Count
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barCategoryGap="30%">
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="oklch(0.26 0 0)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "oklch(0.58 0 0)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "oklch(0.58 0 0)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
              />
              <Tooltip
                contentStyle={{
                  background: "oklch(0.21 0 0)",
                  border: "1px solid oklch(0.26 0 0)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "oklch(0.94 0 0)",
                }}
                cursor={{ fill: "oklch(0.63 0.25 280 / 0.08)" }}
              />
              <Bar
                dataKey="views"
                fill="oklch(0.63 0.25 280)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Action log */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-accent" />
          <h3 className="font-display font-semibold text-sm">
            Recent Admin Actions
          </h3>
        </div>

        {loadingLog ? (
          <div className="space-y-2">
            {["a", "b", "c", "d", "e"].map((k) => (
              <Skeleton key={`skel-l-${k}`} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : !actionLog?.length ? (
          <div
            data-ocid="admin.action_log.empty_state"
            className="text-center py-12 text-muted-foreground bg-card border border-border/40 rounded-2xl"
          >
            <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No admin actions logged yet</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/60 overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_120px_100px_160px] items-center gap-4 px-4 py-2.5 bg-muted/40 border-b border-border/60 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              <span>Action</span>
              <span>Target Type</span>
              <span className="text-right">Target ID</span>
              <span className="text-right">Time</span>
            </div>
            {actionLog.slice(0, 20).map((log, i) => (
              <div
                key={String(log.id)}
                data-ocid={`admin.log.item.${i + 1}`}
                className={`grid md:grid-cols-[1fr_120px_100px_160px] items-center gap-4 px-4 py-3 border-b border-border/40 last:border-0 ${i % 2 === 0 ? "" : "bg-muted/5"}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-sm font-medium truncate">
                    {log.action}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground capitalize">
                  {log.targetType}
                </span>
                <span className="text-xs text-muted-foreground font-mono text-right">
                  #{String(log.targetId)}
                </span>
                <span className="text-xs text-muted-foreground text-right">
                  {new Date(Number(log.createdAt) / 1_000_000).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Admin page ────────────────────────────────────────────────────────────
export default function Admin() {
  const { token, user } = useAuthStore();
  const navigate = useNavigate();

  const isAdmin = user?.role === Variant_admin_user.admin;

  // Access control — all hooks must come before conditional returns
  if (!token) {
    navigate({ to: "/login" });
    return null;
  }

  if (user && !isAdmin) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 px-4 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-20 h-20 rounded-2xl bg-destructive/15 flex items-center justify-center"
          >
            <Shield className="w-10 h-10 text-destructive" />
          </motion.div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground max-w-sm">
              You need administrator privileges to access this panel.
            </p>
          </div>
          <Link to="/">
            <Button data-ocid="admin.access_denied.home_link">
              Back to Home
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-screen-xl mx-auto px-4 py-8 space-y-8">
        {/* Page header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center shadow-[0_0_20px_oklch(0.63_0.25_280/0.2)]">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Admin Panel</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage users, videos, and platform analytics
            </p>
          </div>
        </motion.div>

        {/* Tabs */}
        <Tabs defaultValue="users" data-ocid="admin.tabs">
          <TabsList className="grid w-full max-w-md grid-cols-3 h-10">
            <TabsTrigger
              data-ocid="admin.users_tab"
              value="users"
              className="gap-1.5 text-xs"
            >
              <UserCog className="w-3.5 h-3.5" />
              Users
            </TabsTrigger>
            <TabsTrigger
              data-ocid="admin.videos_tab"
              value="videos"
              className="gap-1.5 text-xs"
            >
              <Film className="w-3.5 h-3.5" />
              Videos
            </TabsTrigger>
            <TabsTrigger
              data-ocid="admin.analytics_tab"
              value="analytics"
              className="gap-1.5 text-xs"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-6">
            <UsersTab token={token} />
          </TabsContent>

          <TabsContent value="videos" className="mt-6">
            <VideosTab token={token} />
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <AnalyticsTab token={token} />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
