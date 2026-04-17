import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  BarChart2,
  Calendar,
  ChevronRight,
  Play,
  Star,
  Trophy,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  apiFollowUser,
  apiGetAllUsers,
  apiGetCreatorVideos,
  apiGetFollowers,
  apiGetPublicProfile,
  apiUnfollowUser,
} from "../api";
import { VideoCard } from "../components/VideoCard";
import { useAuthStore } from "../store";
import type { PublicProfile, Video } from "../types";

// Badge metadata
const BADGE_META: Record<
  string,
  { emoji: string; color: string; desc: string }
> = {
  Beginner: {
    emoji: "🌱",
    color:
      "from-green-500/20 to-emerald-500/10 border-green-500/30 text-green-400",
    desc: "Just getting started",
  },
  Watcher: {
    emoji: "👁️",
    color: "from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-400",
    desc: "Dedicated viewer",
  },
  Creator: {
    emoji: "🎬",
    color:
      "from-purple-500/20 to-violet-500/10 border-purple-500/30 text-purple-400",
    desc: "Content creator",
  },
  Pro: {
    emoji: "⚡",
    color:
      "from-yellow-500/20 to-amber-500/10 border-yellow-500/30 text-yellow-400",
    desc: "Professional level",
  },
  Legend: {
    emoji: "👑",
    color:
      "from-orange-500/20 to-red-500/10 border-orange-500/30 text-orange-400",
    desc: "Legendary status",
  },
};

// Color palette → gradient
const COLOR_GRADIENT: Record<string, string> = {
  purple: "from-purple-500 to-violet-600",
  blue: "from-blue-500 to-cyan-600",
  cyan: "from-cyan-500 to-teal-600",
  pink: "from-pink-500 to-rose-600",
  orange: "from-orange-500 to-amber-600",
  red: "from-red-500 to-rose-600",
  green: "from-green-500 to-emerald-600",
  yellow: "from-yellow-500 to-amber-500",
};

function XpBar({ xp, level }: { xp: bigint; level: bigint }) {
  const lvl = Number(level);
  const currentXp = Number(xp);
  const xpForNext = lvl * 500;
  const xpForCurrent = (lvl - 1) * 500;
  const progress =
    xpForNext > xpForCurrent
      ? Math.min(
          100,
          ((currentXp - xpForCurrent) / (xpForNext - xpForCurrent)) * 100,
        )
      : 100;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Level {lvl} XP Progress</span>
        <span>
          {currentXp.toLocaleString()} / {xpForNext.toLocaleString()} XP
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted/60 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.4 }}
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
        />
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div
      className="max-w-4xl mx-auto px-4 py-8 space-y-6"
      data-ocid="profile.loading_state"
    >
      <div className="bg-card border border-border/60 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="w-24 h-24 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {["s1", "s2", "s3", "s4"].map((k) => (
            <Skeleton key={k} className="h-16 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-4 w-full rounded" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {["v1", "v2", "v3", "v4"].map((k) => (
          <Skeleton key={k} className="aspect-video rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function Profile() {
  const { username } = useParams({ from: "/profile/$username" });
  const { token, user: selfUser } = useAuthStore();
  const queryClient = useQueryClient();

  // Resolve userId from username via user search
  const { data: resolvedUsers, isLoading: loadingUser } = useQuery({
    queryKey: ["user-search", username],
    queryFn: async () => {
      try {
        return await apiGetAllUsers("", username);
      } catch {
        return [];
      }
    },
    staleTime: 60_000,
  });

  const targetUser = resolvedUsers?.find(
    (u) => u.username.toLowerCase() === username.toLowerCase(),
  );
  const targetUserId = targetUser?.id ?? null;

  // Fetch public profile
  const { data: profile, isLoading: loadingProfile } =
    useQuery<PublicProfile | null>({
      queryKey: ["public-profile", targetUserId],
      queryFn: async () => {
        if (!targetUserId) return null;
        return apiGetPublicProfile(targetUserId);
      },
      enabled: !!targetUserId,
    });

  // Fetch creator videos
  const { data: videos, isLoading: loadingVideos } = useQuery<Video[]>({
    queryKey: ["creator-videos", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return [];
      return apiGetCreatorVideos(targetUserId);
    },
    enabled: !!targetUserId,
  });

  // Fetch followers (to check if self is following)
  const { data: followerIds } = useQuery<bigint[]>({
    queryKey: ["followers", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return [];
      return apiGetFollowers(targetUserId);
    },
    enabled: !!targetUserId,
  });

  const selfId = selfUser?.id ?? null;
  const isOwnProfile =
    selfUser?.username.toLowerCase() === username.toLowerCase();
  const isFollowing =
    selfId != null && followerIds?.some((id) => id === selfId) === true;

  // Follow mutation
  const followMut = useMutation({
    mutationFn: async () => {
      if (!token || !targetUserId) throw new Error("Not logged in");
      await apiFollowUser(token, targetUserId);
    },
    onSuccess: () => {
      toast.success(`Following ${username}`);
      queryClient.invalidateQueries({ queryKey: ["followers", targetUserId] });
      queryClient.invalidateQueries({
        queryKey: ["public-profile", targetUserId],
      });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Follow failed"),
  });

  // Unfollow mutation
  const unfollowMut = useMutation({
    mutationFn: async () => {
      if (!token || !targetUserId) throw new Error("Not logged in");
      await apiUnfollowUser(token, targetUserId);
    },
    onSuccess: () => {
      toast.info(`Unfollowed ${username}`);
      queryClient.invalidateQueries({ queryKey: ["followers", targetUserId] });
      queryClient.invalidateQueries({
        queryKey: ["public-profile", targetUserId],
      });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Unfollow failed"),
  });

  const isLoading = loadingUser || loadingProfile || loadingVideos;
  if (isLoading) return <ProfileSkeleton />;

  if (!targetUser) {
    return (
      <div
        className="max-w-4xl mx-auto px-4 py-20 text-center"
        data-ocid="profile.not_found_state"
      >
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="font-display text-2xl font-bold mb-2">User Not Found</h1>
        <p className="text-muted-foreground mb-6">
          No user with username{" "}
          <span className="text-foreground font-medium">@{username}</span>
        </p>
        <Link to="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  const gradientClass =
    COLOR_GRADIENT[targetUser.profileColor] ?? "from-primary to-accent";
  const initials = username.slice(0, 2).toUpperCase();
  const joinDate = new Date(
    Number(targetUser.createdAt / 1_000_000n),
  ).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const level = profile?.level ?? 1n;
  const xp = BigInt(Number(profile?.level ?? 1n) * 120); // approximate
  const badges = profile?.badges ?? [];

  const stats = [
    {
      label: "Uploads",
      value: Number(profile?.totalUploads ?? 0n),
      icon: Upload,
    },
    {
      label: "Followers",
      value: Number(profile?.followersCount ?? 0n),
      icon: Users,
    },
    {
      label: "Following",
      value: Number(profile?.followingCount ?? 0n),
      icon: UserCheck,
    },
    {
      label: "Credits Earned",
      value: Number(profile?.totalCreditsEarned ?? 0n),
      icon: Trophy,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Profile header card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-subtle"
        data-ocid="profile.header_card"
      >
        {/* Banner */}
        <div
          className={`h-24 sm:h-32 bg-gradient-to-r ${gradientClass} opacity-40`}
        />

        <div className="px-6 pb-6">
          {/* Avatar row */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-14">
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br ${gradientClass} flex items-center justify-center text-2xl sm:text-3xl font-bold text-white shrink-0 border-4 border-card shadow-lg`}
            >
              {initials}
            </div>
            <div className="flex-1 min-w-0 pt-2 sm:pt-0 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold leading-none">
                  {username}
                </h1>
                <Badge className="bg-primary/20 text-primary border border-primary/30 text-xs px-2">
                  <Star className="w-3 h-3 mr-1" /> Lv. {Number(level)}
                </Badge>
                {badges.includes("Legend") && (
                  <Badge className="bg-orange-500/15 text-orange-400 border-orange-500/30 text-xs">
                    👑 Legend
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground text-sm mt-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Joined {joinDate}
              </p>
            </div>
            {/* Follow/Unfollow or Settings link */}
            {!isOwnProfile && token && (
              <div className="shrink-0">
                {isFollowing ? (
                  <Button
                    data-ocid="profile.unfollow_button"
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    disabled={unfollowMut.isPending}
                    onClick={() => unfollowMut.mutate()}
                  >
                    <UserCheck className="w-4 h-4" />
                    Following
                  </Button>
                ) : (
                  <Button
                    data-ocid="profile.follow_button"
                    size="sm"
                    className="gap-2 bg-primary hover:bg-primary/90"
                    disabled={followMut.isPending}
                    onClick={() => followMut.mutate()}
                  >
                    <UserPlus className="w-4 h-4" />
                    Follow
                  </Button>
                )}
              </div>
            )}
            {isOwnProfile && (
              <Link to="/profile/settings">
                <Button
                  data-ocid="profile.settings_link"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  Settings <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
            )}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            {stats.map(({ label, value, icon: Icon }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.07 }}
                className="bg-muted/40 rounded-xl px-4 py-3 text-center border border-border/40"
                data-ocid={`profile.stat.${i + 1}`}
              >
                <Icon className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="font-display font-bold text-lg leading-none">
                  {value.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </motion.div>
            ))}
          </div>

          {/* XP bar */}
          <div className="mt-5">
            <XpBar xp={xp} level={level} />
          </div>
        </div>
      </motion.div>

      {/* Badges */}
      {badges.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-card border border-border/60 rounded-2xl p-6 shadow-subtle"
          data-ocid="profile.badges_section"
        >
          <h2 className="font-display font-semibold mb-4 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" /> Badge Collection
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {badges.map((badge, i) => {
              const meta = BADGE_META[badge] ?? {
                emoji: "🏅",
                color:
                  "from-muted/40 to-muted/10 border-border/40 text-foreground",
                desc: "Achievement",
              };
              return (
                <motion.div
                  key={badge}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border bg-gradient-to-b ${meta.color}`}
                  data-ocid={`profile.badge.${i + 1}`}
                >
                  <span className="text-2xl">{meta.emoji}</span>
                  <span className="font-semibold text-xs">{badge}</span>
                  <span className="text-[10px] text-center opacity-70">
                    {meta.desc}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Creator videos */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        data-ocid="profile.videos_section"
      >
        <h2 className="font-display font-semibold mb-4 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-primary" />
          {isOwnProfile ? "My Videos" : `${username}'s Videos`}
          {videos && videos.length > 0 && (
            <Badge variant="secondary" className="ml-1 text-xs">
              {videos.length}
            </Badge>
          )}
        </h2>

        {!videos?.length ? (
          <div
            data-ocid="profile.videos_empty_state"
            className="flex flex-col items-center py-16 text-center border border-dashed border-border/60 rounded-2xl bg-muted/10"
          >
            <Play className="w-12 h-12 text-muted-foreground/25 mb-4" />
            <p className="font-medium text-muted-foreground mb-1">
              No videos uploaded yet
            </p>
            {isOwnProfile && (
              <Link to="/creator/upload">
                <Button
                  data-ocid="profile.upload_cta_button"
                  size="sm"
                  className="mt-3 gap-2"
                >
                  <Upload className="w-4 h-4" /> Upload your first video
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {videos.map((v, i) => (
              <VideoCard key={String(v.id)} video={v} index={i} />
            ))}
          </div>
        )}
      </motion.div>

      {/* XP / level info card if logged in viewing own profile */}
      {isOwnProfile && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 rounded-2xl p-6"
          data-ocid="profile.level_card"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm">Keep leveling up!</p>
              <p className="text-xs text-muted-foreground">
                Watch videos, upload content, and engage with the community to
                earn XP and unlock badges.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
