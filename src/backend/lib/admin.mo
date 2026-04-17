import Types "../types/admin";
import AuthTypes "../types/auth";
import VideoTypes "../types/video";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Order "mo:core/Order";

module {
  public type AdminAction = Types.AdminAction;
  public type User = AuthTypes.User;
  public type User_Public = AuthTypes.User_Public;
  public type Video = VideoTypes.Video;
  public type Result<T, E> = Common.Result<T, E>;

  // Find a user by their Nat id, searching the username-keyed map
  func findUserById(users : Map.Map<Text, User>, userId : Nat) : ?User {
    users.values().find(func(u) { u.id == userId })
  };

  func toPublic(u : User) : User_Public {
    {
      id = u.id;
      username = u.username;
      age = u.age;
      role = u.role;
      createdAt = u.createdAt;
      lastLoginAt = u.lastLoginAt;
      isBanned = u.isBanned;
      profileColor = u.profileColor;
    }
  };

  public func assertAdmin(
    users : Map.Map<Text, User>,
    userId : Nat,
  ) : Result<(), Text> {
    switch (findUserById(users, userId)) {
      case null { #err("Unauthorized") };
      case (?u) {
        switch (u.role) {
          case (#admin) { #ok(()) };
          case (_) { #err("Unauthorized") };
        }
      };
    }
  };

  public func getAllUsers(
    users : Map.Map<Text, User>,
    search : ?Text,
  ) : [User_Public] {
    let all = users.values().map(func(u : User) : User_Public { toPublic(u) });
    switch (search) {
      case null { all.toArray() };
      case (?term) {
        let lower = term.toLower();
        all.filter(func(u) {
          u.username.toLower().contains(#text lower)
        }).toArray()
      };
    }
  };

  public func logAction(
    actionLog : List.List<AdminAction>,
    nextActionId : Nat,
    adminId : Nat,
    action : Text,
    targetId : Nat,
    targetType : Text,
  ) : () {
    actionLog.add({
      id = nextActionId;
      adminId = adminId;
      action = action;
      targetId = targetId;
      targetType = targetType;
      createdAt = Time.now();
    });
  };

  public func banUser(
    users : Map.Map<Text, User>,
    actionLog : List.List<AdminAction>,
    nextActionId : Nat,
    adminId : Nat,
    userId : Nat,
  ) : Result<(), Text> {
    switch (findUserById(users, userId)) {
      case null { #err("User not found") };
      case (?u) {
        let updated = { u with isBanned = true };
        users.add(u.username, updated);
        logAction(actionLog, nextActionId, adminId, "ban_user", userId, "user");
        #ok(())
      };
    }
  };

  public func unbanUser(
    users : Map.Map<Text, User>,
    actionLog : List.List<AdminAction>,
    nextActionId : Nat,
    adminId : Nat,
    userId : Nat,
  ) : Result<(), Text> {
    switch (findUserById(users, userId)) {
      case null { #err("User not found") };
      case (?u) {
        let updated = { u with isBanned = false };
        users.add(u.username, updated);
        logAction(actionLog, nextActionId, adminId, "unban_user", userId, "user");
        #ok(())
      };
    }
  };

  public func adminDeleteUser(
    users : Map.Map<Text, User>,
    actionLog : List.List<AdminAction>,
    nextActionId : Nat,
    adminId : Nat,
    userId : Nat,
  ) : Result<(), Text> {
    switch (findUserById(users, userId)) {
      case null { #err("User not found") };
      case (?u) {
        let updated = { u with isBanned = true };
        users.add(u.username, updated);
        logAction(actionLog, nextActionId, adminId, "delete_user", userId, "user");
        #ok(())
      };
    }
  };

  public func adminDeleteVideo(
    videos : List.List<Video>,
    actionLog : List.List<AdminAction>,
    nextActionId : Nat,
    adminId : Nat,
    videoId : Nat,
  ) : Result<(), Text> {
    switch (videos.findIndex(func(v) { v.id == videoId })) {
      case null { #err("Video not found") };
      case (?idx) {
        let v = videos.at(idx);
        videos.put(idx, { v with isDeleted = true });
        logAction(actionLog, nextActionId, adminId, "delete_video", videoId, "video");
        #ok(())
      };
    }
  };

  public func getAnalytics(
    users : Map.Map<Text, User>,
    videos : List.List<Video>,
  ) : { totalUsers : Nat; totalVideos : Nat; totalViews : Nat; topVideos : [Video] } {
    let totalUsers = users.size();

    let activeVideos = videos.filter(func(v) { not v.isDeleted });
    let totalVideos = activeVideos.size();
    let totalViews = activeVideos.foldLeft(0, func(acc : Nat, v : Video) : Nat { acc + v.viewCount });

    // Sort descending by viewCount to get top 5
    let sorted = activeVideos.sort(func(a : Video, b : Video) : Order.Order {
      if (a.viewCount > b.viewCount) { #less }
      else if (a.viewCount < b.viewCount) { #greater }
      else { #equal }
    });
    let topVideos = sorted.sliceToArray(0, 5);

    { totalUsers; totalVideos; totalViews; topVideos }
  };

  public func getActionLog(
    actionLog : List.List<AdminAction>,
  ) : [AdminAction] {
    // Return last 50 entries in descending order (newest first)
    let size = actionLog.size();
    actionLog.reverse().sliceToArray(0, if (size < 50) size else 50)
  };
};
