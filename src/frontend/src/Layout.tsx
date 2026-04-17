import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  Coins,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Tv,
  Upload,
  User,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { apiGetUnreadNotificationCount, apiLogout } from "./api";
import { Variant_admin_user } from "./backend";
import { useAuthStore } from "./store";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, token, creditBalance, clearAuth, updateNotificationCount } =
    useAuthStore();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Poll unread notification count every 20s when logged in
  const { data: unreadCount } = useQuery({
    queryKey: ["unread-notifications", token],
    queryFn: () => apiGetUnreadNotificationCount(token!),
    enabled: !!token,
    refetchInterval: 20_000,
  });

  useEffect(() => {
    if (unreadCount !== undefined) {
      updateNotificationCount(unreadCount);
    }
  }, [unreadCount, updateNotificationCount]);

  // Close user menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate({ to: "/search", search: { q: searchQuery.trim() } });
      setSearchQuery("");
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await apiLogout(token);
      } catch {
        /* best-effort */
      }
    }
    clearAuth();
    setUserMenuOpen(false);
    navigate({ to: "/" });
  };

  const displayUnread = unreadCount ?? 0;
  const isAdmin = user?.role === Variant_admin_user.admin;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-card border-b border-border/60 shadow-elevated">
        <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center gap-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0 group"
            data-ocid="nav.logo_link"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
              <Tv className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg leading-none hidden sm:block">
              <span className="gradient-accent">Ani</span>
              <span className="text-foreground">Stream</span>
            </span>
          </Link>

          {/* Desktop search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-xl relative"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              data-ocid="header.search_input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search anime, genres, creators..."
              className="pl-9 bg-secondary/50 border-border/50 focus:border-primary/60 h-9 text-sm"
            />
          </form>

          <div className="flex items-center gap-2 ml-auto">
            {/* Notification bell — only when logged in */}
            {token && (
              <Link
                to="/profile/$username"
                params={{ username: user?.username ?? "me" }}
              >
                <Button
                  data-ocid="header.notifications_button"
                  variant="ghost"
                  size="icon"
                  className="relative w-9 h-9 hover:bg-muted/60"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {displayUnread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary rounded-full text-[10px] font-bold text-primary-foreground flex items-center justify-center">
                      {displayUnread > 9 ? "9+" : displayUnread}
                    </span>
                  )}
                </Button>
              </Link>
            )}

            {/* Credits display — only when logged in */}
            {token && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/70 border border-border/50">
                <Coins className="w-3.5 h-3.5 text-yellow-400" />
                <span className="text-xs font-semibold font-mono text-foreground">
                  {creditBalance.toLocaleString()}
                </span>
              </div>
            )}

            {/* User menu or login button */}
            {token && user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  data-ocid="header.user_menu_button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-muted/60 transition-smooth"
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground"
                    style={{
                      background: user.profileColor || "oklch(0.63 0.25 280)",
                    }}
                  >
                    {user.username[0]?.toUpperCase()}
                  </div>
                  <span className="hidden sm:block text-sm font-medium max-w-[100px] truncate">
                    {user.username}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      data-ocid="header.user_dropdown_menu"
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-52 bg-popover border border-border rounded-xl shadow-elevated overflow-hidden"
                    >
                      <div className="px-3 py-2 bg-muted/40 border-b border-border/60">
                        <p className="text-xs text-muted-foreground">
                          Signed in as
                        </p>
                        <p className="text-sm font-semibold truncate">
                          {user.username}
                        </p>
                      </div>
                      <div className="py-1">
                        <Link
                          data-ocid="header.profile_link"
                          to="/profile/$username"
                          params={{ username: user.username }}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/60 transition-smooth"
                        >
                          <User className="w-4 h-4 text-muted-foreground" />
                          Profile
                        </Link>
                        <Link
                          data-ocid="header.creator_link"
                          to="/creator"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/60 transition-smooth"
                        >
                          <Zap className="w-4 h-4 text-muted-foreground" />
                          Creator Studio
                        </Link>
                        <Link
                          data-ocid="header.settings_link"
                          to="/profile/settings"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/60 transition-smooth"
                        >
                          <Settings className="w-4 h-4 text-muted-foreground" />
                          Settings
                        </Link>
                        {isAdmin && (
                          <Link
                            data-ocid="header.admin_link"
                            to="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/60 transition-smooth text-primary"
                          >
                            <Shield className="w-4 h-4" />
                            Admin Panel
                          </Link>
                        )}
                        <Separator className="my-1" />
                        <button
                          type="button"
                          data-ocid="header.logout_button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-destructive/10 text-destructive hover:text-destructive transition-smooth"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button
                    data-ocid="header.login_button"
                    variant="ghost"
                    size="sm"
                    className="h-8"
                  >
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    data-ocid="header.register_button"
                    size="sm"
                    className="h-8 hidden sm:flex"
                  >
                    Get started
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <Button
              data-ocid="header.mobile_menu_button"
              variant="ghost"
              size="icon"
              className="md:hidden w-9 h-9"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile expanded menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              data-ocid="header.mobile_menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-border/60 bg-card"
            >
              <div className="px-4 py-3 space-y-3">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    data-ocid="header.mobile_search_input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search anime..."
                    className="pl-9 bg-secondary/50 h-9 text-sm"
                  />
                </form>
                <div className="flex flex-col gap-1">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-2 py-2 rounded-lg text-sm hover:bg-muted/60 transition-smooth"
                  >
                    <Tv className="w-4 h-4 text-muted-foreground" />
                    Browse
                  </Link>
                  {token && (
                    <>
                      <Link
                        to="/creator"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-2 py-2 rounded-lg text-sm hover:bg-muted/60 transition-smooth"
                      >
                        <Upload className="w-4 h-4 text-muted-foreground" />
                        Creator Studio
                      </Link>
                      <Link
                        to="/profile/settings"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-2 py-2 rounded-lg text-sm hover:bg-muted/60 transition-smooth"
                      >
                        <Settings className="w-4 h-4 text-muted-foreground" />
                        Settings
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <main className="flex-1 bg-background">{children}</main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="bg-card border-t border-border/60 py-8">
        <div className="max-w-screen-2xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Tv className="w-3 h-3 text-primary-foreground" />
              </div>
              <span className="text-sm font-display font-semibold">
                <span className="gradient-accent">Ani</span>
                <span className="text-foreground">Stream</span>
              </span>
            </div>
            <nav className="flex items-center gap-4 text-xs text-muted-foreground">
              {["About", "FAQ", "Terms", "Privacy"].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="hover:text-foreground transition-colors"
                >
                  {item}
                </a>
              ))}
            </nav>
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()}. Built with love using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
