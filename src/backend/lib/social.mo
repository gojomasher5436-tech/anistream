import Types "../types/social";
import VideoTypes "../types/video";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Order "mo:core/Order";

module {
  public type Comment = Types.Comment;
  public type Notification = Types.Notification;
  public type VideoVote = Types.VideoVote;
  public type Result<T, E> = Common.Result<T, E>;

  func pairCompare(a : (Nat, Nat), b : (Nat, Nat)) : Order.Order {
    let c0 = Nat.compare(a.0, b.0);
    if (c0 != #equal) c0 else Nat.compare(a.1, b.1)
  };

  // ── Comments ──────────────────────────────────────────────────────────────

  /// Return all non-deleted comments for a video, sorted asc by createdAt.
  /// Top-level comments first, then replies (parentId != null), each group sorted asc.
  public func getComments(
    comments : List.List<Comment>,
    videoId : Nat,
  ) : [Comment] {
    let visible = comments.filter(func(c) {
      c.videoId == videoId and not c.isDeleted
    });
    let topLevel = visible.filter(func(c) { c.parentId == null });
    let replies = visible.filter(func(c) { c.parentId != null });
    let sortedTop = topLevel.sort(func(a, b) { if (a.createdAt < b.createdAt) #less else if (a.createdAt > b.createdAt) #greater else #equal });
    let sortedReplies = replies.sort(func(a, b) { if (a.createdAt < b.createdAt) #less else if (a.createdAt > b.createdAt) #greater else #equal });
    sortedTop.toArray().concat(sortedReplies.toArray())
  };

  /// Add a comment. Validates body length and 2-level depth.
  /// Returns the new comment's id.
  public func addComment(
    comments : List.List<Comment>,
    nextId : Nat,
    userId : Nat,
    username : Text,
    videoId : Nat,
    body : Text,
    parentId : ?Nat,
  ) : Result<Nat, Text> {
    if (body.size() == 0) { return #err("Comment body cannot be empty") };
    if (body.size() > 500) { return #err("Comment body exceeds 500 characters") };

    // Validate depth — parentId must reference a top-level comment (parentId == null)
    switch (parentId) {
      case (?pid) {
        switch (comments.find(func(c) { c.id == pid })) {
          case null { return #err("Parent comment not found") };
          case (?parent) {
            if (parent.parentId != null) {
              return #err("Replies can only be nested one level deep");
            };
          };
        };
      };
      case null {};
    };

    let comment : Comment = {
      id = nextId;
      videoId;
      userId;
      username;
      body;
      parentId;
      likeCount = 0;
      createdAt = Time.now();
      isDeleted = false;
    };
    comments.add(comment);
    #ok(nextId)
  };

  // ── Votes ──────────────────────────────────────────────────────────────────

  /// Toggle like/dislike on a video. If same vote exists → remove it. Otherwise set it.
  /// Updates likeCount / dislikeCount on the video in-place.
  public func likeVideo(
    videoVotes : Map.Map<(Nat, Nat), Types.VideoVote>,
    videos : List.List<VideoTypes.Video>,
    userId : Nat,
    videoId : Nat,
    isLike : Bool,
  ) : Result<(), Text> {
    // Check video exists
    switch (videos.find(func(v) { v.id == videoId and not v.isDeleted })) {
      case null { return #err("Video not found") };
      case (?_) {};
    };

    let key = (userId, videoId);
    let existing = videoVotes.get(pairCompare, key);

    switch (existing) {
      case (?vote) {
        if (vote.isLike == isLike) {
          // Same vote — remove (toggle off)
          videoVotes.remove(pairCompare, key);
          videos.mapInPlace(func(v) {
            if (v.id != videoId) { v } else {
              if (isLike) {
                { v with likeCount = v.likeCount - 1 }
              } else {
                { v with dislikeCount = if (v.dislikeCount > 0) v.dislikeCount - 1 else 0 }
              }
            }
          });
        } else {
          // Opposite vote — flip it
          videoVotes.add(pairCompare, key, { userId; videoId; isLike });
          videos.mapInPlace(func(v) {
            if (v.id != videoId) { v } else {
              if (isLike) {
                // was dislike, now like
                { v with likeCount = v.likeCount + 1; dislikeCount = if (v.dislikeCount > 0) v.dislikeCount - 1 else 0 }
              } else {
                // was like, now dislike
                { v with likeCount = v.likeCount - 1; dislikeCount = v.dislikeCount + 1 }
              }
            }
          });
        };
      };
      case null {
        // New vote
        videoVotes.add(pairCompare, key, { userId; videoId; isLike });
        videos.mapInPlace(func(v) {
          if (v.id != videoId) { v } else {
            if (isLike) {
              { v with likeCount = v.likeCount + 1 }
            } else {
              { v with dislikeCount = v.dislikeCount + 1 }
            }
          }
        });
      };
    };

    #ok(())
  };

  // ── Follow ────────────────────────────────────────────────────────────────

  public func followUser(
    following : Map.Map<Nat, Set.Set<Nat>>,
    followerId : Nat,
    targetUserId : Nat,
  ) : Result<(), Text> {
    if (followerId == targetUserId) { return #err("Cannot follow yourself") };
    let set = switch (following.get(followerId)) {
      case (?s) { s };
      case null {
        let s = Set.empty<Nat>();
        following.add(followerId, s);
        s
      };
    };
    set.add(targetUserId);
    #ok(())
  };

  public func unfollowUser(
    following : Map.Map<Nat, Set.Set<Nat>>,
    followerId : Nat,
    targetUserId : Nat,
  ) : Result<(), Text> {
    switch (following.get(followerId)) {
      case (?set) { set.remove(targetUserId) };
      case null {};
    };
    #ok(())
  };

  /// Return all user IDs that follow userId (i.e. userId is in their following set).
  public func getFollowers(
    following : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
  ) : [Nat] {
    var result : [Nat] = [];
    for ((followerId, set) in following.entries()) {
      if (set.contains(userId)) {
        result := result.concat([followerId]);
      };
    };
    result
  };

  /// Return all user IDs that userId follows.
  public func getFollowing(
    following : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
  ) : [Nat] {
    switch (following.get(userId)) {
      case (?set) { set.toArray() };
      case null { [] };
    }
  };

  // ── Notifications ─────────────────────────────────────────────────────────

  /// Return up to 50 notifications for user, sorted desc by createdAt.
  public func getNotifications(
    notifications : List.List<Notification>,
    userId : Nat,
  ) : [Notification] {
    let userNotifs = notifications.filter(func(n) { n.userId == userId });
    let sorted = userNotifs.sort(func(a, b) {
      if (a.createdAt > b.createdAt) #less
      else if (a.createdAt < b.createdAt) #greater
      else #equal
    });
    let arr = sorted.toArray();
    if (arr.size() <= 50) { arr } else { arr.sliceToArray(0, 50) }
  };

  public func markNotificationRead(
    notifications : List.List<Notification>,
    userId : Nat,
    notifId : Nat,
  ) : Result<(), Text> {
    var found = false;
    notifications.mapInPlace(func(n) {
      if (n.id == notifId and n.userId == userId) {
        found := true;
        { n with isRead = true }
      } else { n }
    });
    if (found) { #ok(()) } else { #err("Notification not found") }
  };

  public func getUnreadNotificationCount(
    notifications : List.List<Notification>,
    userId : Nat,
  ) : Nat {
    notifications.foldLeft<Nat, Notification>(0, func(acc, n) {
      if (n.userId == userId and not n.isRead) acc + 1 else acc
    })
  };

  public func pushNotification(
    notifications : List.List<Notification>,
    nextId : Nat,
    userId : Nat,
    notifType : Text,
    message : Text,
    link : Text,
  ) : () {
    let notif : Notification = {
      id = nextId;
      userId;
      notifType;
      message;
      link;
      isRead = false;
      createdAt = Time.now();
    };
    notifications.add(notif);
  };
};
