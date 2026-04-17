import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Sparkles, Tv } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { apiGetMe, apiLogin } from "../api";
import { useAuthStore } from "../store";

export default function Login() {
  const navigate = useNavigate();
  const { setToken, setUser } = useAuthStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      const token = await apiLogin(username.trim(), password);
      setToken(token);
      if (rememberMe) {
        localStorage.setItem("anistream_remember", "1");
      } else {
        localStorage.removeItem("anistream_remember");
      }
      const me = await apiGetMe(token);
      setUser(me);
      toast.success(`Welcome back, ${me.username}! 🎌`);
      navigate({ to: "/" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid credentials";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-accent/15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] rounded-full bg-primary/8 blur-[80px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-sm"
      >
        {/* Logo + heading */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent mx-auto flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(var(--primary),0.5)]"
          >
            <Tv className="w-7 h-7 text-primary-foreground" />
            <Sparkles className="absolute -top-1.5 -right-1.5 w-4 h-4 text-accent" />
          </motion.div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Sign in to <span className="gradient-accent">AniStream</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1.5">
            Your anime universe awaits
          </p>
        </div>

        {/* Card */}
        <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error banner */}
            {error && (
              <motion.div
                data-ocid="login.error_state"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-sm"
              >
                <span>⚠</span>
                <span>{error}</span>
              </motion.div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-sm font-medium">
                Username
              </Label>
              <Input
                data-ocid="login.username_input"
                id="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError("");
                }}
                placeholder="your_username"
                autoComplete="username"
                autoFocus
                required
                className="bg-background/60 border-border/60 focus:border-primary/60 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <button
                  type="button"
                  data-ocid="login.forgot_password_link"
                  className="text-xs text-primary hover:text-primary/80 transition-colors"
                  onClick={() =>
                    toast.info(
                      "Password recovery is not available yet. Contact support if needed.",
                    )
                  }
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Input
                  data-ocid="login.password_input"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="pr-10 bg-background/60 border-border/60 focus:border-primary/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  data-ocid="login.show_password_toggle"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="remember"
                data-ocid="login.remember_me_checkbox"
                checked={rememberMe}
                onCheckedChange={(v) => setRememberMe(!!v)}
                className="border-border/60 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label
                htmlFor="remember"
                className="text-sm text-muted-foreground cursor-pointer select-none"
              >
                Remember me
              </Label>
            </div>

            <Button
              data-ocid="login.submit_button"
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold shadow-[0_0_20px_rgba(var(--primary),0.3)] transition-all duration-300"
              disabled={loading || !username.trim() || !password}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-5">
          New to AniStream?{" "}
          <Link
            to="/register"
            data-ocid="login.register_link"
            className="text-primary hover:text-primary/80 font-semibold transition-colors"
          >
            Create account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
