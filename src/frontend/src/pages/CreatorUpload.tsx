import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Film,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { apiUploadVideo } from "../api";
import { useAuthStore } from "../store";

const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Slice of Life",
  "Horror",
  "Fantasy",
  "Romance",
  "Sci-Fi",
];

interface UploadFormData {
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  description: string;
  genre: string;
  tagsRaw: string;
  duration: string;
  isPremium: boolean;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      data-ocid="upload.field_error"
      className="text-destructive text-xs flex items-center gap-1 mt-1"
    >
      <AlertCircle className="w-3 h-3" /> {message}
    </p>
  );
}

function TagPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge variant="secondary" className="gap-1 text-xs">
      <Tag className="w-2.5 h-2.5" />
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove tag ${label}`}
        className="ml-0.5 hover:text-destructive transition-colors"
      >
        <X className="w-2.5 h-2.5" />
      </button>
    </Badge>
  );
}

export default function CreatorUpload() {
  const { token } = useAuthStore();
  const navigate = useNavigate();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [thumbPreviewError, setThumbPreviewError] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UploadFormData>({
    defaultValues: {
      title: "",
      videoUrl: "",
      thumbnailUrl: "",
      description: "",
      genre: GENRES[0],
      tagsRaw: "",
      duration: "",
      isPremium: false,
    },
  });

  const watchedThumbnail = watch("thumbnailUrl");
  const watchedPremium = watch("isPremium");
  const watchedTitle = watch("title");
  const watchedDescription = watch("description");

  if (!token) {
    navigate({ to: "/login" });
    return null;
  }

  // Add tag on Enter or comma
  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitTag();
    }
  }

  function commitTag() {
    const val = tagInput.trim().replace(/,+$/, "");
    if (val && !tags.includes(val) && tags.length < 10) {
      setTags((prev) => [...prev, val]);
    }
    setTagInput("");
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  const onSubmit = async (data: UploadFormData) => {
    setLoading(true);
    try {
      await apiUploadVideo(
        token,
        data.title.trim(),
        data.description.trim(),
        data.genre,
        tags,
        data.videoUrl.trim(),
        data.thumbnailUrl.trim(),
        Number(data.duration) || 0,
        data.isPremium,
      );
      toast.success("Video uploaded! You earned 10 credits 🎉", {
        duration: 5000,
      });
      navigate({ to: "/creator" });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Page header */}
        <div className="flex items-center gap-4 mb-7">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Upload className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Upload Video</h1>
            <p className="text-muted-foreground text-sm">
              Share your content with the community
            </p>
          </div>
        </div>

        {/* Reward banner */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          className="flex items-center gap-3 bg-yellow-400/10 border border-yellow-400/30 rounded-xl px-4 py-3 mb-6"
        >
          <Coins className="w-5 h-5 text-yellow-400 shrink-0" />
          <p className="text-sm font-medium">
            <span className="text-yellow-400 font-bold">
              Uploading earns you 10 credits!
            </span>{" "}
            Keep creating to level up and unlock rewards.
          </p>
        </motion.div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="bg-card border-border/60 p-6 space-y-5">
            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor="title">
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="upload.title_input"
                id="title"
                placeholder="Give your video a compelling title"
                {...register("title", {
                  required: "Title is required",
                  maxLength: {
                    value: 100,
                    message: "Title cannot exceed 100 characters",
                  },
                })}
              />
              <div className="flex items-center justify-between">
                <FieldError message={errors.title?.message} />
                <span className="text-xs text-muted-foreground ml-auto">
                  {watchedTitle.length}/100
                </span>
              </div>
            </div>

            {/* Video URL */}
            <div className="space-y-1.5">
              <Label htmlFor="videoUrl">
                Video URL <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Film className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  data-ocid="upload.video_url_input"
                  id="videoUrl"
                  className="pl-9"
                  placeholder="https://example.com/video.mp4"
                  {...register("videoUrl", {
                    required: "Video URL is required",
                    pattern: {
                      value: /^https?:\/\//,
                      message:
                        "Enter a valid URL starting with http:// or https://",
                    },
                  })}
                />
              </div>
              <FieldError message={errors.videoUrl?.message} />
            </div>

            {/* Thumbnail URL + preview */}
            <div className="space-y-1.5">
              <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
              <Input
                data-ocid="upload.thumbnail_url_input"
                id="thumbnailUrl"
                placeholder="https://example.com/thumbnail.jpg"
                {...register("thumbnailUrl")}
                onChange={(e) => {
                  setThumbPreviewError(false);
                  setValue("thumbnailUrl", e.target.value);
                }}
              />
              {watchedThumbnail && !thumbPreviewError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-2 rounded-xl overflow-hidden border border-border/60 aspect-video bg-muted max-w-xs"
                >
                  <img
                    src={watchedThumbnail}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                    onError={() => setThumbPreviewError(true)}
                  />
                </motion.div>
              )}
              {watchedThumbnail && thumbPreviewError && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3" /> Preview unavailable
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                data-ocid="upload.description_textarea"
                id="description"
                placeholder="Tell viewers what your video is about..."
                rows={3}
                className="resize-none"
                {...register("description", {
                  maxLength: {
                    value: 500,
                    message: "Description cannot exceed 500 characters",
                  },
                })}
              />
              <div className="flex items-center justify-between">
                <FieldError message={errors.description?.message} />
                <span className="text-xs text-muted-foreground ml-auto">
                  {watchedDescription.length}/500
                </span>
              </div>
            </div>

            {/* Genre + Duration row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="genre">Genre</Label>
                <select
                  data-ocid="upload.genre_select"
                  id="genre"
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                  {...register("genre")}
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration (seconds)</Label>
                <Input
                  data-ocid="upload.duration_input"
                  id="duration"
                  type="number"
                  min={0}
                  placeholder="e.g. 1440"
                  {...register("duration", {
                    min: { value: 0, message: "Must be 0 or more" },
                  })}
                />
                <FieldError message={errors.duration?.message} />
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-1.5">
              <Label htmlFor="tagsInput">Tags</Label>
              <Input
                data-ocid="upload.tags_input"
                id="tagsInput"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={commitTag}
                placeholder="Type a tag and press Enter or comma"
              />
              <p className="text-xs text-muted-foreground">
                Press Enter or comma to add. Max 10 tags.
              </p>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {tags.map((tag) => (
                    <TagPill
                      key={tag}
                      label={tag}
                      onRemove={() => removeTag(tag)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Premium toggle */}
            <div className="flex items-center justify-between bg-muted/30 rounded-xl px-4 py-3 border border-border/40">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Premium Content</p>
                <p className="text-xs text-muted-foreground">
                  Viewers spend credits to watch this video
                </p>
              </div>
              <Switch
                data-ocid="upload.premium_toggle"
                checked={watchedPremium}
                onCheckedChange={(checked) => setValue("isPremium", checked)}
                aria-label="Toggle premium content"
              />
            </div>

            {/* Submit row */}
            <div className="flex gap-3 pt-1">
              <Button
                data-ocid="upload.submit_button"
                type="submit"
                className="flex-1 gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground w-4 h-4" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Upload Video
                  </>
                )}
              </Button>
              <Button
                data-ocid="upload.cancel_button"
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => navigate({ to: "/creator" })}
              >
                Cancel
              </Button>
            </div>
          </Card>
        </form>
      </motion.div>
    </div>
  );
}
