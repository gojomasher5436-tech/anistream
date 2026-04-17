import {
  type Backend,
  ExternalBlob,
  Variant_topRated_trending_newest,
  createActor,
} from "./backend";
import type {
  AdminAction,
  AnalyticsData,
  Comment,
  CreditTransaction,
  DailyMission,
  Notification,
  PublicProfile,
  SortBy,
  User,
  UserLevel,
  Video,
} from "./types";

// Env injected by vite-plugin-environment
declare const process: { env: Record<string, string | undefined> };

const CANISTER_ID =
  (typeof process !== "undefined" && process.env.CANISTER_ID_BACKEND) ||
  "bkyz2-fmaaa-aaaaa-qaaaq-cai";

const HOST =
  typeof process !== "undefined" && process.env.DFX_NETWORK === "ic"
    ? "https://icp-api.io"
    : "http://127.0.0.1:4943";

async function noopUpload(_file: ExternalBlob): Promise<Uint8Array> {
  return new Uint8Array();
}
async function noopDownload(_data: Uint8Array): Promise<ExternalBlob> {
  return ExternalBlob.fromURL("");
}

// Singleton actor — created once and reused
let _actor: Backend | null = null;

export function getActor(): Backend {
  if (!_actor) {
    _actor = createActor(CANISTER_ID, noopUpload, noopDownload, {
      agentOptions: { host: HOST },
    });
  }
  return _actor;
}

function sortByToVariant(sortBy: SortBy): Variant_topRated_trending_newest {
  if (sortBy === "trending") return Variant_topRated_trending_newest.trending;
  if (sortBy === "topRated") return Variant_topRated_trending_newest.topRated;
  return Variant_topRated_trending_newest.newest;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function apiRegister(
  username: string,
  password: string,
  age: number,
  securityQuestion?: string,
  securityAnswer?: string,
): Promise<string> {
  const actor = getActor();
  const result = await actor.register(
    username,
    password,
    BigInt(age),
    securityQuestion ?? null,
    securityAnswer ?? null,
  );
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiLogin(
  username: string,
  password: string,
): Promise<string> {
  const actor = getActor();
  const result = await actor.login(username, password);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiLogout(token: string): Promise<void> {
  const actor = getActor();
  await actor.logout(token);
}

export async function apiValidateSession(token: string): Promise<bigint> {
  const actor = getActor();
  const result = await actor.validateSession(token);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiGetMe(token: string): Promise<User> {
  const actor = getActor();
  const result = await actor.getMe(token);
  if (result.__kind__ === "ok") return result.ok as User;
  throw new Error(result.err);
}

export async function apiChangePassword(
  token: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  const actor = getActor();
  const result = await actor.changePassword(token, oldPassword, newPassword);
  if (result.__kind__ === "err") throw new Error(result.err);
}

// ── Videos ───────────────────────────────────────────────────────────────────

export async function apiGetVideos(
  genre: string | null,
  sortBy: SortBy,
  limit: number,
  offset: number,
): Promise<Video[]> {
  const actor = getActor();
  return actor.getVideos(
    genre,
    sortByToVariant(sortBy),
    BigInt(limit),
    BigInt(offset),
  ) as Promise<Video[]>;
}

export async function apiGetVideoById(videoId: bigint): Promise<Video | null> {
  const actor = getActor();
  return actor.getVideoById(videoId) as Promise<Video | null>;
}

export async function apiUploadVideo(
  token: string,
  title: string,
  description: string,
  genre: string,
  tags: string[],
  videoUrl: string,
  thumbnailUrl: string,
  duration: number,
  isPremium: boolean,
): Promise<bigint> {
  const actor = getActor();
  const result = await actor.uploadVideo(
    token,
    title,
    description,
    genre,
    tags,
    videoUrl,
    thumbnailUrl,
    BigInt(duration),
    isPremium,
  );
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiDeleteVideo(
  token: string,
  videoId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.deleteVideo(token, videoId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiRecordView(
  token: string,
  videoId: bigint,
  watchedSeconds: number,
): Promise<void> {
  const actor = getActor();
  await actor.recordView(token, videoId, BigInt(watchedSeconds));
}

export async function apiSearchVideos(
  query: string,
  genre: string | null,
  sortBy: SortBy,
): Promise<Video[]> {
  const actor = getActor();
  return actor.searchVideos(query, genre, sortByToVariant(sortBy)) as Promise<
    Video[]
  >;
}

export async function apiGetCreatorVideos(creatorId: bigint): Promise<Video[]> {
  const actor = getActor();
  return actor.getCreatorVideos(creatorId) as Promise<Video[]>;
}

// ── Watchlist ─────────────────────────────────────────────────────────────────

export async function apiAddToWatchlist(
  token: string,
  videoId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.addToWatchlist(token, videoId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiRemoveFromWatchlist(
  token: string,
  videoId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.removeFromWatchlist(token, videoId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiGetWatchlist(token: string): Promise<Video[]> {
  const actor = getActor();
  const result = await actor.getWatchlist(token);
  if (result.__kind__ === "ok") return result.ok as Video[];
  throw new Error(result.err);
}

// ── Credits ───────────────────────────────────────────────────────────────────

export async function apiGetUserCredits(token: string): Promise<bigint> {
  const actor = getActor();
  const result = await actor.getUserCredits(token);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiClaimDailyLogin(token: string): Promise<bigint> {
  const actor = getActor();
  const result = await actor.claimDailyLogin(token);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiGetTransactionHistory(
  token: string,
): Promise<CreditTransaction[]> {
  const actor = getActor();
  const result = await actor.getTransactionHistory(token);
  if (result.__kind__ === "ok") return result.ok as CreditTransaction[];
  throw new Error(result.err);
}

export async function apiGetDailyMissions(
  token: string,
): Promise<DailyMission[]> {
  const actor = getActor();
  const result = await actor.getDailyMissions(token);
  if (result.__kind__ === "ok") return result.ok as DailyMission[];
  throw new Error(result.err);
}

export async function apiGetUserLevel(token: string): Promise<UserLevel> {
  const actor = getActor();
  const result = await actor.getUserLevel(token);
  if (result.__kind__ === "ok") return result.ok as UserLevel;
  throw new Error(result.err);
}

export async function apiGetUserBalance(userId: bigint): Promise<bigint> {
  const actor = getActor();
  return actor.getUserBalance(userId);
}

export async function apiSpendCredits(
  token: string,
  amount: bigint,
  reason: string,
): Promise<void> {
  const actor = getActor();
  const result = await actor.spendCredits(token, amount, reason);
  if (result.__kind__ === "err") throw new Error(result.err);
}

// ── Social ────────────────────────────────────────────────────────────────────

export async function apiGetComments(videoId: bigint): Promise<Comment[]> {
  const actor = getActor();
  return actor.getComments(videoId) as Promise<Comment[]>;
}

export async function apiAddComment(
  token: string,
  videoId: bigint,
  body: string,
  parentId: bigint | null,
): Promise<bigint> {
  const actor = getActor();
  const result = await actor.addComment(token, videoId, body, parentId);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiLikeVideo(
  token: string,
  videoId: bigint,
  isLike: boolean,
): Promise<void> {
  const actor = getActor();
  const result = await actor.likeVideo(token, videoId, isLike);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiFollowUser(
  token: string,
  targetUserId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.followUser(token, targetUserId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiUnfollowUser(
  token: string,
  targetUserId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.unfollowUser(token, targetUserId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiGetFollowers(userId: bigint): Promise<bigint[]> {
  const actor = getActor();
  return actor.getFollowers(userId);
}

export async function apiGetFollowing(token: string): Promise<bigint[]> {
  const actor = getActor();
  const result = await actor.getFollowing(token);
  if (result.__kind__ === "ok") return result.ok;
  throw new Error(result.err);
}

export async function apiGetPublicProfile(
  userId: bigint,
): Promise<PublicProfile | null> {
  const actor = getActor();
  return actor.getPublicProfile(userId) as Promise<PublicProfile | null>;
}

// ── Notifications ─────────────────────────────────────────────────────────────

export async function apiGetNotifications(
  token: string,
): Promise<Notification[]> {
  const actor = getActor();
  const result = await actor.getNotifications(token);
  if (result.__kind__ === "ok") return result.ok as Notification[];
  throw new Error(result.err);
}

export async function apiMarkNotificationRead(
  token: string,
  notifId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.markNotificationRead(token, notifId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiGetUnreadNotificationCount(
  token: string,
): Promise<number> {
  const actor = getActor();
  const result = await actor.getUnreadNotificationCount(token);
  if (result.__kind__ === "ok") return Number(result.ok);
  throw new Error(result.err);
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export async function apiGetAllUsers(
  token: string,
  search?: string,
): Promise<User[]> {
  const actor = getActor();
  const result = await actor.getAllUsers(token, search ?? null);
  if (result.__kind__ === "ok") return result.ok as User[];
  throw new Error(result.err);
}

export async function apiBanUser(token: string, userId: bigint): Promise<void> {
  const actor = getActor();
  const result = await actor.banUser(token, userId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiUnbanUser(
  token: string,
  userId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.unbanUser(token, userId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiAdminDeleteUser(
  token: string,
  userId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.adminDeleteUser(token, userId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiAdminAdjustCredits(
  token: string,
  userId: bigint,
  amount: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.adminAdjustCredits(token, userId, amount);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiAdminDeleteVideo(
  token: string,
  videoId: bigint,
): Promise<void> {
  const actor = getActor();
  const result = await actor.adminDeleteVideo(token, videoId);
  if (result.__kind__ === "err") throw new Error(result.err);
}

export async function apiGetAnalytics(token: string): Promise<AnalyticsData> {
  const actor = getActor();
  const result = await actor.getAnalytics(token);
  if (result.__kind__ === "ok") return result.ok as AnalyticsData;
  throw new Error(result.err);
}

export async function apiGetActionLog(token: string): Promise<AdminAction[]> {
  const actor = getActor();
  const result = await actor.getActionLog(token);
  if (result.__kind__ === "ok") return result.ok as AdminAction[];
  throw new Error(result.err);
}
