import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Heart,
  Lock,
  Maximize,
  MessageSquare,
  Pause,
  Play,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  apiAddComment,
  apiAddToWatchlist,
  apiFollowUser,
  apiGetComments,
  apiGetFollowers,
  apiGetPublicProfile,
  apiGetVideoById,
  apiGetWatchlist,
  apiLikeVideo,
  apiRecordView,
  apiRemoveFromWatchlist,
  apiUnfollowUser,
} from "../api";
import { useAuthStore } from "../store";
import type { Comment } from "../types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDuration(seconds: bigint): string {
  const s = Number(seconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function formatDate(ts: bigint): string {
  return new Date(Number(ts) / 1_000_000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatRelativeTime(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(ts);
}

// ─── Video Player ─────────────────────────────────────────────────────────────

interface VideoPlayerProps {
  src: string;
  poster?: string;
  videoId: bigint;
  isPremium: boolean;
  onWatchTime: (seconds: number) => void;
}

function VideoPlayer({
  src,
  poster,
  videoId,
  isPremium,
  onWatchTime,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchAccum = useRef(0);
  const lastSaveRef = useRef(0);
  const watchReportedRef = useRef(false);

  const SPEEDS = [0.75, 1, 1.25, 1.5];
  const storageKey = `anistream_pos_${videoId}`;

  // Restore resume position
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const saved = Number.parseFloat(localStorage.getItem(storageKey) ?? "0");
    const onLoaded = () => {
      if (saved > 0 && saved < vid.duration - 5) {
        vid.currentTime = saved;
        toast.info(
          `Resuming from ${formatDuration(BigInt(Math.floor(saved)))}`,
        );
      }
    };
    vid.addEventListener("loadedmetadata", onLoaded);
    return () => vid.removeEventListener("loadedmetadata", onLoaded);
  }, [storageKey]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 3000);
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play();
    } else {
      vid.pause();
    }
    showControls();
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const ct = vid.currentTime;
    setCurrentTime(ct);

    // Save position every 10s
    if (ct - lastSaveRef.current >= 10) {
      localStorage.setItem(storageKey, String(ct));
      lastSaveRef.current = ct;
    }

    // Accumulate watch time
    watchAccum.current += 0.25; // timeupdate fires ~4x/sec
    if (watchAccum.current >= 300 && !watchReportedRef.current) {
      watchReportedRef.current = true;
      onWatchTime(Math.round(watchAccum.current));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid) return;
    const t = Number.parseFloat(e.target.value);
    vid.currentTime = t;
    setCurrentTime(t);
    showControls();
  };

  const handleSpeedChange = (s: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = s;
    setSpeed(s);
    setShowSpeedMenu(false);
    showControls();
  };

  const handleFullscreen = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      vid.requestFullscreen();
    }
  };

  const progressPct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className="relative group bg-black rounded-2xl overflow-hidden shadow-elevated select-none"
      onMouseMove={showControls}
      data-ocid="video.player"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full aspect-video object-contain"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          setPlaying(false);
          localStorage.removeItem(storageKey);
        }}
        preload="metadata"
      >
        <track kind="captions" srcLang="en" label="English" />
      </video>

      {/* Quality badge */}
      <div className="absolute top-3 right-3 pointer-events-none">
        <Badge className="bg-black/70 text-foreground border-0 text-xs font-mono backdrop-blur-sm">
          1080p HD
        </Badge>
      </div>

      {/* Center play/pause indicator */}
      <AnimatePresence>
        {!playing && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="w-16 h-16 rounded-full bg-black/60 border border-white/20 flex items-center justify-center backdrop-blur-sm">
              <Play className="w-7 h-7 text-white fill-white translate-x-0.5" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls overlay */}
      <AnimatePresence>
        {controlsVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 pt-10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Progress bar */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 mb-3 accent-primary cursor-pointer"
              style={{
                background: `linear-gradient(to right, var(--tw-ring-color, oklch(0.63 0.25 280)) ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%)`,
              }}
              data-ocid="video.seek_input"
            />

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="text-white hover:text-primary transition-colors"
                aria-label={playing ? "Pause" : "Play"}
                data-ocid="video.play_button"
              >
                {playing ? (
                  <Pause className="w-5 h-5 fill-white" />
                ) : (
                  <Play className="w-5 h-5 fill-white" />
                )}
              </button>

              <Volume2 className="w-4 h-4 text-white/60" />

              <span className="text-xs text-white/80 font-mono tabular-nums ml-1">
                {formatDuration(BigInt(Math.floor(currentTime)))} /{" "}
                {formatDuration(BigInt(Math.floor(duration)))}
              </span>

              <div className="ml-auto flex items-center gap-2">
                {/* Speed selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSpeedMenu((v) => !v);
                    }}
                    className="text-xs text-white/80 hover:text-white font-mono border border-white/20 rounded px-2 py-0.5 transition-colors"
                    data-ocid="video.speed_button"
                  >
                    {speed}x
                  </button>
                  <AnimatePresence>
                    {showSpeedMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        className="absolute bottom-full right-0 mb-1 bg-popover border border-border rounded-lg shadow-elevated overflow-hidden"
                        data-ocid="video.speed_menu"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {SPEEDS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleSpeedChange(s)}
                            className={`block w-full text-left px-4 py-1.5 text-xs font-mono hover:bg-muted transition-colors ${
                              speed === s
                                ? "text-primary font-bold"
                                : "text-foreground"
                            }`}
                          >
                            {s}x
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="text-white/80 hover:text-white transition-colors"
                  aria-label="Fullscreen"
                  data-ocid="video.fullscreen_button"
                >
                  <Maximize className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Premium lock overlay */}
      {isPremium && !src && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
          <Lock className="w-10 h-10 text-primary" />
          <p className="text-lg font-display font-bold">Premium Content</p>
        </div>
      )}
    </div>
  );
}

// ─── Comment Item ─────────────────────────────────────────────────────────────

interface CommentItemProps {
  comment: Comment;
  replies: Comment[];
  token: string | null;
  onReply: (parentId: bigint, body: string) => Promise<void>;
  index: number;
}

function CommentItem({
  comment,
  replies,
  token,
  onReply,
  index,
}: CommentItemProps) {
  const [showReplies, setShowReplies] = useState(false);
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitReply = async () => {
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText("");
      setShowReplyInput(false);
      setShowReplies(true);
    } finally {
      setSubmitting(false);
    }
  };

  const initials = comment.username[0]?.toUpperCase() ?? "?";

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex gap-3"
      data-ocid={`video.comment.item.${index}`}
    >
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0 mt-0.5"
        aria-hidden
      >
        {initials}
      </div>

      <div className="flex-1 min-w-0">
        <div className="bg-card border border-border/50 rounded-xl px-3 py-2.5">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-foreground">
              {comment.username}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {formatRelativeTime(comment.createdAt)}
            </span>
          </div>
          <p className="text-sm text-muted-foreground break-words leading-relaxed">
            {comment.body}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-1 pl-1">
          <button
            type="button"
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary transition-colors"
            data-ocid={`video.comment.like.${index}`}
          >
            <Heart className="w-3 h-3" />
            {Number(comment.likeCount)}
          </button>
          {token && (
            <button
              type="button"
              onClick={() => setShowReplyInput((v) => !v)}
              className="text-[11px] text-muted-foreground hover:text-primary transition-colors"
              data-ocid={`video.comment.reply_button.${index}`}
            >
              Reply
            </button>
          )}
          {replies.length > 0 && (
            <button
              type="button"
              onClick={() => setShowReplies((v) => !v)}
              className="flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-accent transition-colors"
              data-ocid={`video.comment.toggle_replies.${index}`}
            >
              {showReplies ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
              {replies.length} {replies.length === 1 ? "reply" : "replies"}
            </button>
          )}
        </div>

        {/* Reply input */}
        <AnimatePresence>
          {showReplyInput && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 space-y-2 overflow-hidden"
            >
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Replying to @${comment.username}…`}
                rows={2}
                className="resize-none text-sm"
                data-ocid={`video.comment.reply_input.${index}`}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleSubmitReply}
                  disabled={submitting || !replyText.trim()}
                  data-ocid={`video.comment.reply_submit.${index}`}
                >
                  {submitting ? "Posting…" : "Reply"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowReplyInput(false)}
                  data-ocid={`video.comment.reply_cancel.${index}`}
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Nested replies */}
        <AnimatePresence>
          {showReplies && replies.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 space-y-2 pl-4 border-l-2 border-primary/20 overflow-hidden"
            >
              {replies.map((reply, ri) => (
                <div
                  key={String(reply.id)}
                  className="flex gap-2"
                  data-ocid={`video.comment.reply.${index}.${ri + 1}`}
                >
                  <div className="w-6 h-6 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-[10px] font-bold text-accent shrink-0 mt-0.5">
                    {reply.username[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0 bg-card border border-border/40 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        {reply.username}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {formatRelativeTime(reply.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground break-words">
                      {reply.body}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function VideoDetail() {
  const { id } = useParams({ from: "/video/$id" });
  const navigate = useNavigate();
  const { token, user, creditBalance } = useAuthStore();
  const videoId = BigInt(id);
  const queryClient = useQueryClient();

  // ── Comment optimistic state ───────────────────────────────────────────────
  const [pendingComments, setPendingComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // ── Watchlist local toggle state ───────────────────────────────────────────
  const [inWatchlist, setInWatchlist] = useState(false);

  // ── Queries ───────────────────────────────────────────────────────────────
  const { data: video, isLoading } = useQuery({
    queryKey: ["video", id],
    queryFn: () => apiGetVideoById(videoId),
  });

  const { data: comments = [], refetch: refetchComments } = useQuery({
    queryKey: ["comments", id],
    queryFn: () => apiGetComments(videoId),
    enabled: !!video,
  });

  const { data: creatorProfile } = useQuery({
    queryKey: ["profile", String(video?.creatorId)],
    queryFn: () => apiGetPublicProfile(video!.creatorId),
    enabled: !!video,
  });

  const { data: followers = [] } = useQuery({
    queryKey: ["followers", String(video?.creatorId)],
    queryFn: () => apiGetFollowers(video!.creatorId),
    enabled: !!video,
  });

  const { data: watchlist = [] } = useQuery({
    queryKey: ["watchlist", token],
    queryFn: () => apiGetWatchlist(token!),
    enabled: !!token,
  });

  // ── Derived state ─────────────────────────────────────────────────────────
  const isFollowing = user ? followers.includes(user.id) : false;
  const allComments = [
    ...comments,
    ...pendingComments.filter(
      (p) => !comments.some((c) => String(c.id) === String(p.id)),
    ),
  ];
  const topComments = allComments.filter((c) => !c.parentId);
  const commentCount = allComments.length;

  // Sync watchlist state
  useEffect(() => {
    if (watchlist.length > 0) {
      setInWatchlist(watchlist.some((v) => String(v.id) === id));
    }
  }, [watchlist, id]);

  // ── Mutations ─────────────────────────────────────────────────────────────
  const likeMutation = useMutation({
    mutationFn: ({ isLike }: { isLike: boolean }) => {
      if (!token) throw new Error("Login required");
      return apiLikeVideo(token, videoId, isLike);
    },
    onSuccess: (_, { isLike }) => {
      toast.success(isLike ? "Liked!" : "Disliked");
      queryClient.invalidateQueries({ queryKey: ["video", id] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed");
    },
  });

  const followMutation = useMutation({
    mutationFn: () => {
      if (!token || !video) throw new Error("Login required");
      return isFollowing
        ? apiUnfollowUser(token, video.creatorId)
        : apiFollowUser(token, video.creatorId);
    },
    onSuccess: () => {
      toast.success(isFollowing ? "Unfollowed" : "Following!");
      queryClient.invalidateQueries({
        queryKey: ["followers", String(video?.creatorId)],
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed");
    },
  });

  const watchlistMutation = useMutation({
    mutationFn: () => {
      if (!token) throw new Error("Login required");
      return inWatchlist
        ? apiRemoveFromWatchlist(token, videoId)
        : apiAddToWatchlist(token, videoId);
    },
    onMutate: () => setInWatchlist((v) => !v),
    onSuccess: () => {
      toast.success(
        inWatchlist ? "Removed from watchlist" : "Added to watchlist!",
      );
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    },
    onError: () => {
      setInWatchlist((v) => !v);
      toast.error("Failed to update watchlist");
    },
  });

  // ── Watch time tracker ────────────────────────────────────────────────────
  const handleWatchTime = useCallback(
    (seconds: number) => {
      if (!token) return;
      apiRecordView(token, videoId, seconds).catch(() => {});
    },
    [token, videoId],
  );

  // ── Add comment ───────────────────────────────────────────────────────────
  const handleAddComment = async () => {
    if (!token || !commentText.trim()) return;
    const body = commentText.trim();
    setCommentText("");
    const optimistic: Comment = {
      id: BigInt(Date.now()),
      videoId,
      userId: user!.id,
      username: user!.username,
      body,
      likeCount: BigInt(0),
      isDeleted: false,
      parentId: undefined,
      createdAt: BigInt(Date.now() * 1_000_000),
    };
    setPendingComments((prev) => [optimistic, ...prev]);
    setSubmittingComment(true);
    try {
      await apiAddComment(token, videoId, body, null);
      await refetchComments();
      setPendingComments((prev) =>
        prev.filter((c) => String(c.id) !== String(optimistic.id)),
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to post comment",
      );
      setPendingComments((prev) =>
        prev.filter((c) => String(c.id) !== String(optimistic.id)),
      );
      setCommentText(body);
    } finally {
      setSubmittingComment(false);
    }
  };

  // ── Reply handler ─────────────────────────────────────────────────────────
  const handleReply = async (parentId: bigint, body: string) => {
    if (!token || !user) throw new Error("Login required");
    const optimistic: Comment = {
      id: BigInt(Date.now()),
      videoId,
      userId: user.id,
      username: user.username,
      body,
      likeCount: BigInt(0),
      isDeleted: false,
      parentId,
      createdAt: BigInt(Date.now() * 1_000_000),
    };
    setPendingComments((prev) => [...prev, optimistic]);
    await apiAddComment(token, videoId, body, parentId);
    await refetchComments();
    setPendingComments((prev) =>
      prev.filter((c) => String(c.id) !== String(optimistic.id)),
    );
    toast.success("Reply posted!");
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div
        className="max-w-5xl mx-auto px-4 py-8 space-y-5"
        data-ocid="video.loading_state"
      >
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <Skeleton className="h-8 w-2/3 rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  if (!video) {
    return (
      <div
        className="max-w-5xl mx-auto px-4 py-20 text-center"
        data-ocid="video.error_state"
      >
        <div className="text-5xl mb-4">😶</div>
        <p className="text-2xl font-display font-bold mb-2">Video not found</p>
        <p className="text-muted-foreground mb-6">
          This video may have been removed or doesn't exist.
        </p>
        <Button
          onClick={() => navigate({ to: "/" })}
          data-ocid="video.back_button"
        >
          Back to Home
        </Button>
      </div>
    );
  }

  // ── Premium lock ──────────────────────────────────────────────────────────
  const premiumLocked = video.isPremium && (!token || creditBalance < 50);

  return (
    <div
      className="max-w-5xl mx-auto px-4 py-6 space-y-6"
      data-ocid="video.page"
    >
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate({ to: "/" })}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        data-ocid="video.back_link"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Browse
      </button>

      {/* Player or Premium Lock */}
      {premiumLocked ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="aspect-video rounded-2xl bg-card border border-border/60 flex flex-col items-center justify-center gap-4 shadow-elevated"
          data-ocid="video.premium_lock"
        >
          <div className="w-16 h-16 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-display text-xl font-bold mb-1">
              Premium Content
            </p>
            <p className="text-sm text-muted-foreground">
              Unlock this video for 50 credits
            </p>
          </div>
          {token ? (
            <Button
              onClick={() => toast.info("Credit spend coming soon")}
              className="gap-2"
              data-ocid="video.unlock_button"
            >
              <Heart className="w-4 h-4" />
              Unlock for 50 Credits
            </Button>
          ) : (
            <Button
              onClick={() => navigate({ to: "/login" })}
              data-ocid="video.login_to_unlock"
            >
              Sign in to Unlock
            </Button>
          )}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {video.videoUrl ? (
            <VideoPlayer
              src={video.videoUrl}
              poster={video.thumbnailUrl || undefined}
              videoId={videoId}
              isPremium={video.isPremium}
              onWatchTime={handleWatchTime}
            />
          ) : (
            <div className="aspect-video rounded-2xl bg-card border border-border/60 flex items-center justify-center">
              <p className="text-muted-foreground">Video not available</p>
            </div>
          )}
        </motion.div>
      )}

      {/* Info + actions */}
      <div className="space-y-4">
        {/* Title row */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-bold leading-snug mb-2 break-words">
              {video.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Badge className="bg-primary/15 text-primary border-primary/30 text-xs">
                {video.genre}
              </Badge>
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                {Number(video.viewCount).toLocaleString()} views
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(video.duration)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDate(video.uploadedAt)}
              </span>
              {video.isPremium && (
                <Badge className="bg-accent/15 text-accent border-accent/30 text-xs">
                  ✦ Premium
                </Badge>
              )}
            </div>
            {/* Tags */}
            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {video.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/50"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              data-ocid="video.like_button"
              variant="secondary"
              size="sm"
              onClick={() => {
                if (!token) {
                  toast.error("Sign in to like");
                  return;
                }
                likeMutation.mutate({ isLike: true });
              }}
              className="gap-1.5"
            >
              <ThumbsUp className="w-4 h-4" />
              {Number(video.likeCount).toLocaleString()}
            </Button>
            <Button
              data-ocid="video.dislike_button"
              variant="secondary"
              size="sm"
              onClick={() => {
                if (!token) {
                  toast.error("Sign in to rate");
                  return;
                }
                likeMutation.mutate({ isLike: false });
              }}
              className="gap-1.5"
            >
              <ThumbsDown className="w-4 h-4" />
              {Number(video.dislikeCount)}
            </Button>
            <Button
              data-ocid="video.watchlist_button"
              variant={inWatchlist ? "default" : "outline"}
              size="sm"
              onClick={() => {
                if (!token) {
                  toast.error("Sign in to save");
                  return;
                }
                watchlistMutation.mutate();
              }}
              className="gap-1.5"
            >
              {inWatchlist ? (
                <>
                  <BookmarkCheck className="w-4 h-4" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  Watchlist
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Description */}
        {video.description && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border/50 rounded-xl p-4"
          >
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {video.description}
            </p>
          </motion.div>
        )}

        {/* Creator section */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border/50 rounded-xl p-4 flex items-center gap-4"
          data-ocid="video.creator_section"
        >
          <button
            type="button"
            onClick={() =>
              creatorProfile &&
              navigate({
                to: "/profile/$username",
                params: { username: creatorProfile.username },
              })
            }
            className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
            data-ocid="video.creator_link"
          >
            <div className="w-11 h-11 rounded-full bg-primary/20 border-2 border-primary/40 flex items-center justify-center text-base font-bold text-primary shrink-0">
              {creatorProfile?.username[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {creatorProfile?.username ?? "Creator"}
              </p>
              <p className="text-xs text-muted-foreground">
                {followers.length.toLocaleString()} followers
                {creatorProfile && (
                  <> · {Number(creatorProfile.totalUploads)} videos</>
                )}
              </p>
            </div>
          </button>

          {token && user && String(user.id) !== String(video.creatorId) && (
            <Button
              size="sm"
              variant={isFollowing ? "secondary" : "default"}
              onClick={() => followMutation.mutate()}
              disabled={followMutation.isPending}
              className="gap-1.5 shrink-0"
              data-ocid="video.follow_button"
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  Following
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Follow
                </>
              )}
            </Button>
          )}
        </motion.div>
      </div>

      {/* Comments section */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="space-y-4"
        data-ocid="video.comments_section"
      >
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          Comments ({commentCount})
        </h2>

        {/* Comment input */}
        {token ? (
          <div className="space-y-2.5 bg-card border border-border/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary">
                {user?.username[0]?.toUpperCase()}
              </div>
              <span className="text-sm font-medium">{user?.username}</span>
            </div>
            <Textarea
              data-ocid="video.comment_textarea"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share your thoughts on this episode…"
              rows={3}
              className="resize-none"
            />
            <Button
              data-ocid="video.comment_submit_button"
              size="sm"
              onClick={handleAddComment}
              disabled={submittingComment || !commentText.trim()}
            >
              {submittingComment ? "Posting…" : "Post Comment"}
            </Button>
          </div>
        ) : (
          <div
            className="bg-card border border-border/50 rounded-xl p-4 text-center"
            data-ocid="video.comment_login_prompt"
          >
            <p className="text-sm text-muted-foreground mb-3">
              Sign in to join the conversation
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate({ to: "/login" })}
              data-ocid="video.comment_login_button"
            >
              Sign In
            </Button>
          </div>
        )}

        {/* Comment list */}
        {topComments.length === 0 ? (
          <div
            className="text-center py-10 text-muted-foreground"
            data-ocid="video.comments_empty_state"
          >
            <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No comments yet. Be the first to comment!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {topComments.map((comment, i) => {
              const replies = allComments.filter(
                (c) =>
                  c.parentId !== undefined &&
                  String(c.parentId) === String(comment.id),
              );
              return (
                <CommentItem
                  key={String(comment.id)}
                  comment={comment}
                  replies={replies}
                  token={token}
                  onReply={handleReply}
                  index={i + 1}
                />
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
