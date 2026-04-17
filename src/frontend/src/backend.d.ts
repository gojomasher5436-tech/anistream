import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Video {
    id: bigint;
    dislikeCount: bigint;
    title: string;
    duration: bigint;
    likeCount: bigint;
    isDeleted: boolean;
    thumbnailUrl: string;
    isPremium: boolean;
    tags: Array<string>;
    creatorId: UserId;
    description: string;
    viewCount: bigint;
    genre: string;
    videoUrl: string;
    uploadedAt: Timestamp;
}
export type Timestamp = bigint;
export type Result_2 = {
    __kind__: "ok";
    ok: string;
} | {
    __kind__: "err";
    err: string;
};
export interface Comment {
    id: bigint;
    likeCount: bigint;
    isDeleted: boolean;
    username: string;
    body: string;
    userId: UserId;
    createdAt: Timestamp;
    parentId?: bigint;
    videoId: bigint;
}
export interface User_Public {
    id: UserId;
    age: bigint;
    username: string;
    lastLoginAt: Timestamp;
    createdAt: Timestamp;
    role: Variant_admin_user;
    isBanned: boolean;
    profileColor: string;
}
export type Result_6 = {
    __kind__: "ok";
    ok: Array<CreditTransaction>;
} | {
    __kind__: "err";
    err: string;
};
export type Result_5 = {
    __kind__: "ok";
    ok: {
        xp: bigint;
        badges: Array<string>;
        level: bigint;
    };
} | {
    __kind__: "err";
    err: string;
};
export type Result_9 = {
    __kind__: "ok";
    ok: Array<DailyMission>;
} | {
    __kind__: "err";
    err: string;
};
export type Result_12 = {
    __kind__: "ok";
    ok: Array<AdminAction>;
} | {
    __kind__: "err";
    err: string;
};
export type Result_1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: string;
};
export interface DailyMission {
    id: bigint;
    reward: bigint;
    completed: boolean;
    description: string;
    progress: bigint;
    target: bigint;
}
export type Result_4 = {
    __kind__: "ok";
    ok: User_Public;
} | {
    __kind__: "err";
    err: string;
};
export type UserId = bigint;
export type Result_11 = {
    __kind__: "ok";
    ok: Array<User_Public>;
} | {
    __kind__: "err";
    err: string;
};
export type Result = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: string;
};
export type Result_3 = {
    __kind__: "ok";
    ok: Array<Video>;
} | {
    __kind__: "err";
    err: string;
};
export type Result_10 = {
    __kind__: "ok";
    ok: {
        totalViews: bigint;
        totalVideos: bigint;
        topVideos: Array<Video>;
        totalUsers: bigint;
    };
} | {
    __kind__: "err";
    err: string;
};
export interface Notification {
    id: bigint;
    notifType: string;
    userId: UserId;
    link: string;
    createdAt: Timestamp;
    isRead: boolean;
    message: string;
}
export type Result_8 = {
    __kind__: "ok";
    ok: Array<bigint>;
} | {
    __kind__: "err";
    err: string;
};
export interface AdminAction {
    id: bigint;
    action: string;
    createdAt: Timestamp;
    targetType: string;
    adminId: UserId;
    targetId: bigint;
}
export type Result_7 = {
    __kind__: "ok";
    ok: Array<Notification>;
} | {
    __kind__: "err";
    err: string;
};
export interface CreditTransaction {
    id: bigint;
    userId: UserId;
    createdAt: Timestamp;
    amount: bigint;
    reason: string;
}
export enum Variant_admin_user {
    admin = "admin",
    user = "user"
}
export enum Variant_topRated_trending_newest {
    topRated = "topRated",
    trending = "trending",
    newest = "newest"
}
export interface backendInterface {
    addComment(token: string, videoId: bigint, body: string, parentId: bigint | null): Promise<Result>;
    addToWatchlist(token: string, videoId: bigint): Promise<Result_1>;
    adminAdjustCredits(token: string, userId: bigint, amount: bigint): Promise<Result_1>;
    adminDeleteUser(token: string, userId: bigint): Promise<Result_1>;
    adminDeleteVideo(token: string, videoId: bigint): Promise<Result_1>;
    awardCredits(token: string, amount: bigint, reason: string): Promise<Result_1>;
    banUser(token: string, userId: bigint): Promise<Result_1>;
    changePassword(token: string, oldPassword: string, newPassword: string): Promise<Result_1>;
    claimDailyLogin(token: string): Promise<Result>;
    deleteVideo(token: string, videoId: bigint): Promise<Result_1>;
    followUser(token: string, targetUserId: bigint): Promise<Result_1>;
    getActionLog(token: string): Promise<Result_12>;
    getAllUsers(token: string, search: string | null): Promise<Result_11>;
    getAnalytics(token: string): Promise<Result_10>;
    getComments(videoId: bigint): Promise<Array<Comment>>;
    getCreatorVideos(creatorId: bigint): Promise<Array<Video>>;
    getDailyMissions(token: string): Promise<Result_9>;
    getFollowers(userId: bigint): Promise<Array<bigint>>;
    getFollowing(token: string): Promise<Result_8>;
    getMe(token: string): Promise<Result_4>;
    getNotifications(token: string): Promise<Result_7>;
    getPublicProfile(userId: bigint): Promise<{
        username: string;
        followersCount: bigint;
        totalCreditsEarned: bigint;
        badges: Array<string>;
        level: bigint;
        followingCount: bigint;
        totalUploads: bigint;
    } | null>;
    getTransactionHistory(token: string): Promise<Result_6>;
    getUnreadNotificationCount(token: string): Promise<Result>;
    getUserBalance(userId: bigint): Promise<bigint>;
    getUserCredits(token: string): Promise<Result>;
    getUserLevel(token: string): Promise<Result_5>;
    getUserProfile(token: string): Promise<Result_4>;
    getVideoById(videoId: bigint): Promise<Video | null>;
    getVideos(genre: string | null, sortBy: Variant_topRated_trending_newest, limit: bigint, offset: bigint): Promise<Array<Video>>;
    getWatchlist(token: string): Promise<Result_3>;
    likeVideo(token: string, videoId: bigint, isLike: boolean): Promise<Result_1>;
    login(username: string, password: string): Promise<Result_2>;
    logout(token: string): Promise<Result_1>;
    markNotificationRead(token: string, notifId: bigint): Promise<Result_1>;
    recordView(token: string, videoId: bigint, watchedSeconds: bigint): Promise<Result_1>;
    register(username: string, password: string, age: bigint, securityQuestion: string | null, securityAnswer: string | null): Promise<Result_2>;
    removeFromWatchlist(token: string, videoId: bigint): Promise<Result_1>;
    searchVideos(searchQuery: string, genre: string | null, sortBy: Variant_topRated_trending_newest): Promise<Array<Video>>;
    spendCredits(token: string, amount: bigint, reason: string): Promise<Result_1>;
    unbanUser(token: string, userId: bigint): Promise<Result_1>;
    unfollowUser(token: string, targetUserId: bigint): Promise<Result_1>;
    uploadVideo(token: string, title: string, description: string, genre: string, tags: Array<string>, videoUrl: string, thumbnailUrl: string, duration: bigint, isPremium: boolean): Promise<Result>;
    validateSession(token: string): Promise<Result>;
}
