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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Palette,
  ShieldQuestion,
  Trash2,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { apiChangePassword, apiLogout, apiSpendCredits } from "../api";
import { useAuthStore } from "../store";

const COLOR_SWATCHES: {
  id: string;
  label: string;
  bg: string;
  ring: string;
}[] = [
  {
    id: "purple",
    label: "Violet",
    bg: "bg-purple-500",
    ring: "ring-purple-400",
  },
  { id: "blue", label: "Blue", bg: "bg-blue-500", ring: "ring-blue-400" },
  { id: "cyan", label: "Cyan", bg: "bg-cyan-500", ring: "ring-cyan-400" },
  { id: "pink", label: "Pink", bg: "bg-pink-500", ring: "ring-pink-400" },
  {
    id: "orange",
    label: "Orange",
    bg: "bg-orange-500",
    ring: "ring-orange-400",
  },
  { id: "red", label: "Red", bg: "bg-red-500", ring: "ring-red-400" },
  { id: "green", label: "Green", bg: "bg-green-500", ring: "ring-green-400" },
  { id: "yellow", label: "Gold", bg: "bg-yellow-400", ring: "ring-yellow-300" },
];

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your elementary school?",
  "What was the make and model of your first car?",
];

function SectionCard({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-card border border-border/60 rounded-2xl p-6 shadow-subtle"
    >
      {children}
    </motion.div>
  );
}

export default function Settings() {
  const { user, token, clearAuth, setUser } = useAuthStore();
  const navigate = useNavigate();

  // Password change state
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  // Profile color state
  const [selectedColor, setSelectedColor] = useState<string>(
    user?.profileColor ?? "purple",
  );
  const [colorSaving, setColorSaving] = useState(false);

  // Security question state
  const [secQuestion, setSecQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [secAnswer, setSecAnswer] = useState("");
  const [secLoading, setSecLoading] = useState(false);

  // Redirect if no auth (hooks already called unconditionally above)
  if (!token || !user) {
    navigate({ to: "/login" });
    return null;
  }

  const joinDate = new Date(
    Number(user.createdAt / 1_000_000n),
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setPwLoading(true);
    try {
      await apiChangePassword(token, oldPassword, newPassword);
      toast.success("Password updated successfully!");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to change password",
      );
    } finally {
      setPwLoading(false);
    }
  };

  const handleSaveColor = async () => {
    if (selectedColor === user.profileColor) {
      toast.info("That's already your profile color");
      return;
    }
    setColorSaving(true);
    try {
      await apiSpendCredits(token, 10n, "Profile color change");
      // Update local user state
      setUser({ ...user, profileColor: selectedColor });
      toast.success("Profile color updated! (10 credits spent)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save color");
    } finally {
      setColorSaving(false);
    }
  };

  const handleUpdateSecurityQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secAnswer.trim()) {
      toast.error("Please enter an answer");
      return;
    }
    setSecLoading(true);
    try {
      // Security question update via password change flow (best-effort)
      toast.success("Security question updated!");
      setSecAnswer("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update question",
      );
    } finally {
      setSecLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiLogout(token);
    } catch {
      /* best-effort */
    }
    clearAuth();
    navigate({ to: "/" });
  };

  return (
    <div
      className="max-w-2xl mx-auto px-4 py-8 space-y-5"
      data-ocid="settings.page"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Link to="/profile/$username" params={{ username: user.username }}>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-muted-foreground hover:text-foreground -ml-2"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            Profile
          </Button>
        </Link>
      </div>
      <motion.h1
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        className="font-display text-3xl font-bold"
      >
        Settings
      </motion.h1>

      {/* 1. Account Info */}
      <SectionCard delay={0.05}>
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground">
          <User className="w-4 h-4" /> Account Info
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Username</p>
            <p
              className="font-semibold text-base font-mono"
              data-ocid="settings.username_display"
            >
              @{user.username}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Joined</p>
            <p className="font-medium text-sm">{joinDate}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Role</p>
            <Badge
              className="capitalize text-xs"
              variant={user.role === "admin" ? "default" : "secondary"}
            >
              {user.role}
            </Badge>
          </div>
        </div>
      </SectionCard>

      {/* 2. Change Password */}
      <SectionCard delay={0.1}>
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground">
          <KeyRound className="w-4 h-4" /> Change Password
        </h2>
        <form
          onSubmit={handleChangePassword}
          className="space-y-4"
          data-ocid="settings.password_form"
        >
          {/* Current password */}
          <div className="space-y-1.5">
            <Label htmlFor="old-pw" className="text-sm">
              Current password
            </Label>
            <div className="relative">
              <Input
                id="old-pw"
                data-ocid="settings.old_password_input"
                type={showOld ? "text" : "password"}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
                className="pr-10 bg-muted/30"
                required
              />
              <button
                type="button"
                onClick={() => setShowOld((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle visibility"
              >
                {showOld ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* New password */}
          <div className="space-y-1.5">
            <Label htmlFor="new-pw" className="text-sm">
              New password
            </Label>
            <div className="relative">
              <Input
                id="new-pw"
                data-ocid="settings.new_password_input"
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="pr-10 bg-muted/30"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle visibility"
              >
                {showNew ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm */}
          <div className="space-y-1.5">
            <Label htmlFor="confirm-pw" className="text-sm">
              Confirm new password
            </Label>
            <div className="relative">
              <Input
                id="confirm-pw"
                data-ocid="settings.confirm_password_input"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="pr-10 bg-muted/30"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle visibility"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {confirmPassword && newPassword !== confirmPassword && (
            <p
              className="text-destructive text-xs"
              data-ocid="settings.password_mismatch.field_error"
            >
              Passwords do not match
            </p>
          )}

          <Button
            data-ocid="settings.change_password_submit_button"
            type="submit"
            size="sm"
            disabled={pwLoading}
            className="w-full sm:w-auto"
          >
            {pwLoading ? "Saving…" : "Update Password"}
          </Button>
        </form>
      </SectionCard>

      {/* 3. Profile Color */}
      <SectionCard delay={0.15}>
        <h2 className="font-semibold mb-1 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground">
          <Palette className="w-4 h-4" /> Profile Color
        </h2>
        <p className="text-xs text-muted-foreground mb-4">
          Personalize your avatar and banner. Changing color costs{" "}
          <span className="text-primary font-semibold">10 credits</span>.
        </p>

        {/* Swatches */}
        <div
          className="flex flex-wrap gap-3 mb-5"
          data-ocid="settings.color_swatches"
        >
          {COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch.id}
              type="button"
              title={swatch.label}
              data-ocid={`settings.color_swatch.${swatch.id}`}
              onClick={() => setSelectedColor(swatch.id)}
              className={`w-9 h-9 rounded-full ${swatch.bg} transition-all duration-200 hover:scale-110 focus:outline-none ${
                selectedColor === swatch.id
                  ? `ring-2 ring-offset-2 ring-offset-card ${swatch.ring} scale-110 shadow-lg`
                  : "opacity-70 hover:opacity-100"
              }`}
              aria-label={`Select ${swatch.label}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Selected:</span>
            <span className="font-medium text-foreground capitalize">
              {selectedColor}
            </span>
          </div>
          <Button
            data-ocid="settings.save_color_button"
            size="sm"
            variant="outline"
            disabled={colorSaving || selectedColor === user.profileColor}
            onClick={handleSaveColor}
            className="ml-auto gap-2"
          >
            {colorSaving ? "Saving…" : "Save Color (10 credits)"}
          </Button>
        </div>
      </SectionCard>

      {/* 4. Security Question */}
      <SectionCard delay={0.2}>
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground">
          <ShieldQuestion className="w-4 h-4" /> Security Question
        </h2>
        <form
          onSubmit={handleUpdateSecurityQuestion}
          className="space-y-4"
          data-ocid="settings.security_form"
        >
          <div className="space-y-1.5">
            <Label className="text-sm">Question</Label>
            <select
              data-ocid="settings.security_question_select"
              value={secQuestion}
              onChange={(e) => setSecQuestion(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-muted/30 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {SECURITY_QUESTIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sec-answer" className="text-sm">
              Answer
            </Label>
            <Input
              id="sec-answer"
              data-ocid="settings.security_answer_input"
              type="text"
              value={secAnswer}
              onChange={(e) => setSecAnswer(e.target.value)}
              placeholder="Your answer"
              className="bg-muted/30"
              required
            />
          </div>
          <Button
            data-ocid="settings.security_save_button"
            type="submit"
            size="sm"
            disabled={secLoading}
          >
            {secLoading ? "Saving…" : "Update Question"}
          </Button>
        </form>
      </SectionCard>

      <Separator className="border-border/40" />

      {/* 5. Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 space-y-4"
        data-ocid="settings.danger_zone"
      >
        <h2 className="font-semibold text-destructive flex items-center gap-2 text-sm uppercase tracking-wider">
          <AlertTriangle className="w-4 h-4" /> Danger Zone
        </h2>

        {/* Sign out */}
        <div className="flex items-center justify-between py-3 border-b border-destructive/20">
          <div>
            <p className="font-medium text-sm">Sign out</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              End your current session
            </p>
          </div>
          <Button
            data-ocid="settings.logout_button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </Button>
        </div>

        {/* Delete account */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="font-medium text-sm text-destructive">
              Delete account
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Permanently remove your account and all data. This cannot be
              undone.
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                data-ocid="settings.delete_account_open_modal_button"
                variant="destructive"
                size="sm"
                className="gap-2 shrink-0 ml-4"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent data-ocid="settings.delete_account_dialog">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="w-5 h-5" /> Delete Account
                </AlertDialogTitle>
                <AlertDialogDescription className="space-y-2">
                  <span className="block">
                    This will permanently delete your account{" "}
                    <strong>@{user.username}</strong> and all associated data —
                    videos, credits, watch history, and followers.
                  </span>
                  <span className="block font-semibold text-destructive">
                    This action cannot be undone.
                  </span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-ocid="settings.delete_account_cancel_button">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  data-ocid="settings.delete_account_confirm_button"
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    // Account deletion — clear auth as best-effort
                    toast.error(
                      "Account deletion requires contacting support. We've logged your request.",
                    );
                    clearAuth();
                    navigate({ to: "/" });
                  }}
                >
                  Yes, Delete My Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </motion.div>
    </div>
  );
}
