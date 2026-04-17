import { Badge } from "@/components/ui/badge";
import { Link } from "@tanstack/react-router";
import { Clock, Crown, Eye, Play } from "lucide-react";
import { motion } from "motion/react";
import type { Video } from "../types";

interface VideoCardProps {
  video: Video;
  index?: number;
}

function formatViews(count: bigint): string {
  const n = Number(count);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatDuration(seconds: bigint): string {
  const total = Number(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function timeAgo(ts: bigint): string {
  const ms = Number(ts / 1_000_000n);
  const diff = Date.now() - ms;
  const days = Math.floor(diff / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function VideoCard({ video, index = 0 }: VideoCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.4) }}
      data-ocid={`video.item.${index + 1}`}
    >
      <Link
        to="/video/$id"
        params={{ id: String(video.id) }}
        className="group block"
      >
        {/* Thumbnail */}
        <div className="relative aspect-video rounded-xl overflow-hidden bg-muted/50 border border-border/40 shadow-subtle group-hover:shadow-elevated group-hover:border-primary/30 transition-all duration-300 group-hover:-translate-y-0.5">
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-secondary to-muted">
              <Play className="w-10 h-10 text-muted-foreground/40" />
            </div>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
              <Play className="w-5 h-5 text-primary-foreground ml-0.5" />
            </div>
          </div>

          {/* Duration badge */}
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-background/80 backdrop-blur-sm text-xs font-mono font-medium">
            {formatDuration(video.duration)}
          </div>

          {/* Premium badge */}
          {video.isPremium && (
            <div className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-yellow-500/90 backdrop-blur-sm text-xs font-bold text-yellow-950">
              <Crown className="w-3 h-3" />
              Premium
            </div>
          )}
        </div>

        {/* Info */}
        <div className="mt-2.5 space-y-1 min-w-0">
          <h3 className="font-display font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            {video.title}
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-4 rounded bg-primary/15 text-primary border-0 font-medium"
            >
              {video.genre}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 min-w-0">
              <Eye className="w-3 h-3 shrink-0" />
              {formatViews(video.viewCount)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 shrink-0" />
              {timeAgo(video.uploadedAt)}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default VideoCard;
