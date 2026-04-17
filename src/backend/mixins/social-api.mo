import SocialLib "../lib/social";
import SocialTypes "../types/social";
import VideoTypes "../types/video";
import AuthTypes "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";
import Time "mo:core/Time";

mixin (
  comments : List.List<SocialTypes.Comment>,
  notifications : List.List<SocialTypes.Notification>,
  following : Map.Map<Nat, Set.Set<Nat>>,
  videoVotes : Map.Map<(Nat, Nat), SocialTypes.VideoVote>,
  sessions : List.List<AuthTypes.Session>,
  videos : List.List<VideoTypes.Video>,
  usersById : Map.Map<Nat, Text>,
) {
  // ── Helpers ────────────────────────────────────────────────────────────────

  func resolveSocialSession(token : Text) : ?Nat {
    switch (sessions.find(func(s : AuthTypes.Session) : Bool { s.token == token })) {
      case (?s) { if (s.expiresAt > Time.now()) { ?s.userId } else { null } };
      case null { null };
    };
  };

  func lookupUsername(userId : Nat) : Text {
    switch (usersById.get(userId)) {
      case (?name) { name };
      case null { "user_" # debug_show(userId) };
    };
  };

  // ── Comments ───────────────────────────────────────────────────────────────

  public query func getComments(videoId : Nat) : async [SocialTypes.Comment] {
    SocialLib.getComments(comments, videoId)
  };

  public shared func addComment(
    token : Text,
    videoId : Nat,
    body : Text,
    parentId : ?Nat,
  ) : async Common.Result<Nat, Text> {
    switch (resolveSocialSession(token)) {
      case null { return #err("Unauthorized") };
      case (?userId) {
        let username = lookupUsername(userId);
        let commentId = comments.size() + 1;
        SocialLib.addComment(comments, commentId, userId, username, videoId, body, parentId)
      };
    };
  };

  // ── Votes ──────────────────────────────────────────────────────────────────

  public shared func likeVideo(
    token : Text,
    videoId : Nat,
    isLike : Bool,
  ) : async Common.Result<(), Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        SocialLib.likeVideo(videoVotes, videos, userId, videoId, isLike)
      };
    };
  };

  // ── Follow ─────────────────────────────────────────────────────────────────

  public shared func followUser(
    token : Text,
    targetUserId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        SocialLib.followUser(following, userId, targetUserId)
      };
    };
  };

  public shared func unfollowUser(
    token : Text,
    targetUserId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        SocialLib.unfollowUser(following, userId, targetUserId)
      };
    };
  };

  public query func getFollowers(userId : Nat) : async [Nat] {
    SocialLib.getFollowers(following, userId)
  };

  public shared func getFollowing(token : Text) : async Common.Result<[Nat], Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        #ok(SocialLib.getFollowing(following, userId))
      };
    };
  };

  // ── Notifications ──────────────────────────────────────────────────────────

  public shared func getNotifications(
    token : Text
  ) : async Common.Result<[SocialTypes.Notification], Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        #ok(SocialLib.getNotifications(notifications, userId))
      };
    };
  };

  public shared func markNotificationRead(
    token : Text,
    notifId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        SocialLib.markNotificationRead(notifications, userId, notifId)
      };
    };
  };

  public shared func getUnreadNotificationCount(
    token : Text
  ) : async Common.Result<Nat, Text> {
    switch (resolveSocialSession(token)) {
      case null { #err("Unauthorized") };
      case (?userId) {
        #ok(SocialLib.getUnreadNotificationCount(notifications, userId))
      };
    };
  };
};
