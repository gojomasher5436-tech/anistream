import AdminLib "../lib/admin";
import AuthLib "../lib/auth";
import CreditLib "../lib/credit";
import AdminTypes "../types/admin";
import AuthTypes "../types/auth";
import VideoTypes "../types/video";
import CreditTypes "../types/credit";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";

mixin (
  users : Map.Map<Text, AuthTypes.User>,
  videos : List.List<VideoTypes.Video>,
  actionLog : List.List<AdminTypes.AdminAction>,
  sessions : List.List<AuthTypes.Session>,
  credits : Map.Map<Nat, CreditTypes.UserCredits>,
  transactions : List.List<CreditTypes.CreditTransaction>,
) {
  // Resolve caller from session token and assert admin role
  func resolveAdmin(token : Text) : Common.Result<Nat, Text> {
    switch (AuthLib.validateSession(sessions, token)) {
      case (#err(e)) { #err(e) };
      case (#ok(userId)) {
        switch (AdminLib.assertAdmin(users, userId)) {
          case (#err(e)) { #err(e) };
          case (#ok(())) { #ok(userId) };
        }
      };
    }
  };

  public shared func getAllUsers(
    token : Text,
    search : ?Text,
  ) : async Common.Result<[AuthTypes.User_Public], Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(_)) { #ok(AdminLib.getAllUsers(users, search)) };
    }
  };

  public shared func banUser(
    token : Text,
    userId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(adminId)) {
        let actionId = actionLog.size() + 1;
        AdminLib.banUser(users, actionLog, actionId, adminId, userId)
      };
    }
  };

  public shared func unbanUser(
    token : Text,
    userId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(adminId)) {
        let actionId = actionLog.size() + 1;
        AdminLib.unbanUser(users, actionLog, actionId, adminId, userId)
      };
    }
  };

  public shared func adminDeleteUser(
    token : Text,
    userId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(adminId)) {
        let actionId = actionLog.size() + 1;
        AdminLib.adminDeleteUser(users, actionLog, actionId, adminId, userId)
      };
    }
  };

  public shared func adminAdjustCredits(
    token : Text,
    userId : Nat,
    amount : Int,
  ) : async Common.Result<(), Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(_)) {
        let txId = transactions.size() + 1;
        CreditLib.adminAdjustCredits(credits, transactions, txId, userId, amount)
      };
    }
  };

  public shared func adminDeleteVideo(
    token : Text,
    videoId : Nat,
  ) : async Common.Result<(), Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(adminId)) {
        let actionId = actionLog.size() + 1;
        AdminLib.adminDeleteVideo(videos, actionLog, actionId, adminId, videoId)
      };
    }
  };

  public shared func getAnalytics(
    token : Text
  ) : async Common.Result<{ totalUsers : Nat; totalVideos : Nat; totalViews : Nat; topVideos : [VideoTypes.Video] }, Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(_)) { #ok(AdminLib.getAnalytics(users, videos)) };
    }
  };

  public shared func getActionLog(
    token : Text
  ) : async Common.Result<[AdminTypes.AdminAction], Text> {
    switch (resolveAdmin(token)) {
      case (#err(e)) { #err(e) };
      case (#ok(_)) { #ok(AdminLib.getActionLog(actionLog)) };
    }
  };
};
