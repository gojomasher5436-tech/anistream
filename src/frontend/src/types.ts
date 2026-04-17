import type { Variant_admin_user } from "./backend";

// Re-export backend types and define app-level types

export type UserId = bigint;
export type Timestamp = bigint;

export interface Video {
  id: bigint;
  title: string;
  description: string;
  genre: string;
  tags: string[];
  videoUrl: string;
  thumbnailUrl: string;
  duration: bigint;
  viewCount: bigint;
  likeCount: bigint;
  dislikeCount: bigint;
  isPremium: boolean;
  isDeleted: boolean;
  creatorId: UserId;
  uploadedAt: Timestamp;
}

export interface User {
  id: UserId;
  username: string;
  age: bigint;
  role: Variant_admin_user;
  isBanned: boolean;
  profileColor: string;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}

export interface Comment {
  id: bigint;
  videoId: bigint;
  userId: UserId;
  username: string;
  body: string;
  likeCount: bigint;
  isDeleted: boolean;
  parentId?: bigint;
  createdAt: Timestamp;
}

export interface Notification {
  id: bigint;
  userId: UserId;
  notifType: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: Timestamp;
}

export interface CreditTransaction {
  id: bigint;
  userId: UserId;
  amount: bigint;
  reason: string;
  createdAt: Timestamp;
}

export interface DailyMission {
  id: bigint;
  description: string;
  reward: bigint;
  progress: bigint;
  target: bigint;
  completed: boolean;
}

export interface UserLevel {
  level: bigint;
  xp: bigint;
  badges: string[];
}

export interface PublicProfile {
  username: string;
  level: bigint;
  badges: string[];
  totalUploads: bigint;
  followersCount: bigint;
  followingCount: bigint;
  totalCreditsEarned: bigint;
}

export interface AdminAction {
  id: bigint;
  adminId: UserId;
  action: string;
  targetType: string;
  targetId: bigint;
  createdAt: Timestamp;
}

export interface AnalyticsData {
  totalUsers: bigint;
  totalVideos: bigint;
  totalViews: bigint;
  topVideos: Video[];
}

export type SortBy = "trending" | "newest" | "topRated";
