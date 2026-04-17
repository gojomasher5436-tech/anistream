import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Eye, EyeOff, Sparkles, Tv, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { apiGetMe, apiLogin, apiRegister } from "../api";
import { useAuthStore } from "../store";

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What is your mother's maiden name?",
  "Who was your childhood best friend?",
  "What was the name of your first school?",
  "What city were you born in?",
] as const;

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-destructive" };
  if (score <= 2) return { score: 2, label: "Fair", color: "bg-yellow-500" };
  if (score <= 3) return { score: 3, label: "Good", color: "bg-primary/70" };
  return { score: 4, label: "Strong", color: "bg-primary" };
}

function isValidUsername(u: string): boolean {
  return /^[a-zA-Z0-9_]{3,30}$/.test(u);
}

export default function Register() {
  const navigate = useNavigate();
  const { setToken, setUser } = useAuthStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [age, setAge] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const pwStrength = getPasswordStrength(password);

  const validate = (fields?: string[]): Record<string, string> => {
    const e: Record<string, string> = {};
    const check = (f: string) => !fields || fields.includes(f);

    if (check("username")) {
      if (!username.trim()) e.username = "Username is required";
      else if (!isValidUsername(username.trim()))
        e.username = "3–30 chars, letters/numbers/underscores only";
    }
    if (check("password")) {
      if (password.length < 8) e.password = "Minimum 8 characters";
    }
    if (check("confirmPassword")) {
      if (confirmPassword && confirmPassword !== password)
        e.confirmPassword = "Passwords do not match";
      else if (!confirmPassword)
        e.confirmPassword = "Please confirm your password";
    }
    if (check("age")) {
      if (!age) e.age = "Age is required";
      else if (Number(age) < 13) e.age = "You must be 13 or older to join";
      else if (Number(age) > 120) e.age = "Please enter a valid age";
    }
    return e;
  };

  const handleBlur = (field: string) => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((prev) => ({ ...prev, ...validate([field]) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const allFields = ["username", "password", "confirmPassword", "age"];
    setTouched(Object.fromEntries(allFields.map((f) => [f, true])));
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await apiRegister(
        username.trim(),
        password,
        Number(age),
        securityQuestion || undefined,
        securityAnswer || undefined,
      );
      const token = await apiLogin(username.trim(), password);
      setToken(token);
      const me = await apiGetMe(token);
      setUser(me);
      toast.success("Welcome to AniStream! Your journey begins! 🎌");
      navigate({ to: "/" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      setErrors({ form: msg });
    } finally {
      setLoading(false);
    }
  };

  const usernameValid =
    username.trim().length > 0 && isValidUsername(username.trim());
  const usernameInvalid = touched.username && !usernameValid;

  return (
    <div className="relative min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-accent/15 blur-[120px]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[200px] rounded-full bg-accent/8 blur-[80px]" />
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
            Join <span className="gradient-accent">AniStream</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1.5">
            Start your anime journey today
          </p>
        </div>

        {/* Card */}
        <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Form-level error */}
            {errors.form && (
              <motion.div
                data-ocid="register.error_state"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-sm"
              >
                <span>⚠</span>
                <span>{errors.form}</span>
              </motion.div>
            )}

            {/* Username */}
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-sm font-medium">
                Username
              </Label>
              <div className="relative">
                <Input
                  data-ocid="register.username_input"
                  id="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (touched.username) {
                      const e2 = validate(["username"]);
                      setErrors((prev) => ({
                        ...prev,
                        username: e2.username ?? "",
                      }));
                    }
                  }}
                  onBlur={() => handleBlur("username")}
                  placeholder="cool_username_123"
                  autoComplete="username"
                  autoFocus
                  className={`pr-9 bg-background/60 transition-colors ${
                    usernameInvalid
                      ? "border-destructive/60 focus:border-destructive"
                      : usernameValid
                        ? "border-primary/40 focus:border-primary/60"
                        : "border-border/60 focus:border-primary/60"
                  }`}
                />
                {touched.username && username.trim().length > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameValid ? (
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    ) : (
                      <XCircle className="w-4 h-4 text-destructive" />
                    )}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                3–30 characters, letters, numbers and underscores
              </p>
              {errors.username && touched.username && (
                <p
                  data-ocid="register.username_field_error"
                  className="text-xs text-destructive"
                >
                  {errors.username}
                </p>
              )}
            </div>

            {/* Age */}
            <div className="space-y-1.5">
              <Label htmlFor="age" className="text-sm font-medium">
                Age
              </Label>
              <Input
                data-ocid="register.age_input"
                id="age"
                type="number"
                min={13}
                max={120}
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  if (touched.age) {
                    const e2 = validate(["age"]);
                    setErrors((prev) => ({ ...prev, age: e2.age ?? "" }));
                  }
                }}
                onBlur={() => handleBlur("age")}
                placeholder="Your age"
                className="bg-background/60 border-border/60 focus:border-primary/60 transition-colors"
              />
              {errors.age && touched.age && (
                <p
                  data-ocid="register.age_field_error"
                  className="text-xs text-destructive"
                >
                  {errors.age}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Input
                  data-ocid="register.password_input"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (touched.password) {
                      const e2 = validate(["password"]);
                      setErrors((prev) => ({
                        ...prev,
                        password: e2.password ?? "",
                      }));
                    }
                  }}
                  onBlur={() => handleBlur("password")}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="pr-10 bg-background/60 border-border/60 focus:border-primary/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  data-ocid="register.show_password_toggle"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {/* Password strength meter */}
              {password.length > 0 && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          i <= pwStrength.score ? pwStrength.color : "bg-border"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Strength:{" "}
                    <span
                      className={`font-medium ${
                        pwStrength.score <= 1
                          ? "text-destructive"
                          : pwStrength.score === 2
                            ? "text-yellow-500"
                            : "text-primary"
                      }`}
                    >
                      {pwStrength.label}
                    </span>
                  </p>
                </div>
              )}
              {errors.password && touched.password && (
                <p
                  data-ocid="register.password_field_error"
                  className="text-xs text-destructive"
                >
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium">
                Confirm Password
              </Label>
              <div className="relative">
                <Input
                  data-ocid="register.confirm_password_input"
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (touched.confirmPassword) {
                      const match = e.target.value === password;
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: match ? "" : "Passwords do not match",
                      }));
                    }
                  }}
                  onBlur={() => handleBlur("confirmPassword")}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className={`pr-10 bg-background/60 transition-colors ${
                    touched.confirmPassword && confirmPassword
                      ? confirmPassword === password
                        ? "border-primary/40 focus:border-primary/60"
                        : "border-destructive/60 focus:border-destructive"
                      : "border-border/60 focus:border-primary/60"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  data-ocid="register.show_confirm_toggle"
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && touched.confirmPassword && (
                <p
                  data-ocid="register.confirm_password_field_error"
                  className="text-xs text-destructive"
                >
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Security question (optional) */}
            <div className="space-y-3 pt-1">
              <p className="text-xs text-muted-foreground border-t border-border/40 pt-3">
                <span className="font-medium text-foreground">Optional:</span>{" "}
                Security question for account recovery
              </p>
              <div className="space-y-1.5">
                <Label
                  htmlFor="securityQuestion"
                  className="text-sm font-medium"
                >
                  Security Question
                </Label>
                <Select
                  value={securityQuestion}
                  onValueChange={setSecurityQuestion}
                >
                  <SelectTrigger
                    data-ocid="register.security_question_select"
                    id="securityQuestion"
                    className="bg-background/60 border-border/60"
                  >
                    <SelectValue placeholder="Choose a question…" />
                  </SelectTrigger>
                  <SelectContent>
                    {SECURITY_QUESTIONS.map((q) => (
                      <SelectItem key={q} value={q}>
                        {q}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {securityQuestion && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-1.5"
                >
                  <Label
                    htmlFor="securityAnswer"
                    className="text-sm font-medium"
                  >
                    Your Answer
                  </Label>
                  <Input
                    data-ocid="register.security_answer_input"
                    id="securityAnswer"
                    value={securityAnswer}
                    onChange={(e) => setSecurityAnswer(e.target.value)}
                    placeholder="Your answer…"
                    className="bg-background/60 border-border/60 focus:border-primary/60 transition-colors"
                  />
                </motion.div>
              )}
            </div>

            <Button
              data-ocid="register.submit_button"
              type="submit"
              className="w-full mt-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground font-semibold shadow-[0_0_20px_rgba(var(--primary),0.3)] transition-all duration-300"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Creating account…
                </span>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-5">
          Already have an account?{" "}
          <Link
            to="/login"
            data-ocid="register.login_link"
            className="text-primary hover:text-primary/80 font-semibold transition-colors"
          >
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
