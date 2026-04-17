import { create } from "zustand";
import type { User } from "./types";

interface AuthStore {
  user: User | null;
  token: string | null;
  creditBalance: number;
  unreadNotifications: number;
  loginStreak: number;

  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  clearAuth: () => void;
  updateCredits: (balance: number) => void;
  updateNotificationCount: (count: number) => void;
  setLoginStreak: (streak: number) => void;
}

const TOKEN_KEY = "anistream_token";

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: localStorage.getItem(TOKEN_KEY),
  creditBalance: 0,
  unreadNotifications: 0,
  loginStreak: 0,

  setUser: (user) => set({ user }),

  setToken: (token) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    set({ token });
  },

  clearAuth: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({
      user: null,
      token: null,
      creditBalance: 0,
      unreadNotifications: 0,
      loginStreak: 0,
    });
  },

  updateCredits: (balance) => set({ creditBalance: balance }),
  updateNotificationCount: (count) => set({ unreadNotifications: count }),
  setLoginStreak: (streak) => set({ loginStreak: streak }),
}));
