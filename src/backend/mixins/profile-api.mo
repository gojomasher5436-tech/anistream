import ProfileLib "../lib/profile";
import AuthLib "../lib/auth";
import AuthTypes "../types/auth";
import VideoTypes "../types/video";
import CreditTypes "../types/credit";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";

mixin (
  users : Map.Map<Text, AuthTypes.User>,
  videos : List.List<VideoTypes.Video>,
  credits : Map.Map<Nat, CreditTypes.UserCredits>,
  following : Map.Map<Nat, Set.Set<Nat>>,
  sessions : List.List<AuthTypes.Session>,
) {
  public query func getPublicProfile(
    userId : Nat
  ) : async ?{ username : Text; level : Nat; badges : [Text]; totalUploads : Nat; totalCreditsEarned : Nat; followersCount : Nat; followingCount : Nat } {
    ProfileLib.getPublicProfile(users, videos, credits, following, userId)
  };

  public shared func getUserProfile(
    token : Text
  ) : async Common.Result<AuthTypes.User_Public, Text> {
    switch (AuthLib.validateSession(sessions, token)) {
      case (#err(e)) { #err(e) };
      case (#ok(userId)) {
        switch (ProfileLib.getUserPublic(users, userId)) {
          case null { #err("User not found") };
          case (?pub) { #ok(pub) };
        }
      };
    }
  };
};
