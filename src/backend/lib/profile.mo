import AuthTypes "../types/auth";
import VideoTypes "../types/video";
import CreditTypes "../types/credit";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";

module {
  public type User = AuthTypes.User;
  public type User_Public = AuthTypes.User_Public;
  public type Video = VideoTypes.Video;
  public type UserCredits = CreditTypes.UserCredits;
  public type Result<T, E> = Common.Result<T, E>;

  public type PublicProfile = {
    username : Text;
    level : Nat;
    badges : [Text];
    totalUploads : Nat;
    totalCreditsEarned : Nat;
    followersCount : Nat;
    followingCount : Nat;
  };

  // Compute level from total credits earned (simple threshold system)
  func computeLevel(totalEarned : Nat) : Nat {
    if (totalEarned >= 10000) 10
    else if (totalEarned >= 5000) 9
    else if (totalEarned >= 2500) 8
    else if (totalEarned >= 1500) 7
    else if (totalEarned >= 800) 6
    else if (totalEarned >= 400) 5
    else if (totalEarned >= 200) 4
    else if (totalEarned >= 100) 3
    else if (totalEarned >= 40) 2
    else 1
  };

  // Derive badge list from level
  func computeBadges(level : Nat) : [Text] {
    if (level >= 10) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran", "Elite", "Master", "Legend", "Mythic", "Transcendent"]
    else if (level >= 9) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran", "Elite", "Master", "Legend", "Mythic"]
    else if (level >= 8) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran", "Elite", "Master", "Legend"]
    else if (level >= 7) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran", "Elite", "Master"]
    else if (level >= 6) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran", "Elite"]
    else if (level >= 5) ["Newcomer", "Rising Star", "Regular", "Dedicated", "Veteran"]
    else if (level >= 4) ["Newcomer", "Rising Star", "Regular", "Dedicated"]
    else if (level >= 3) ["Newcomer", "Rising Star", "Regular"]
    else if (level >= 2) ["Newcomer", "Rising Star"]
    else ["Newcomer"]
  };

  // Count how many users follow the given userId
  func countFollowers(following : Map.Map<Nat, Set.Set<Nat>>, userId : Nat) : Nat {
    var count : Nat = 0;
    for ((_, followSet) in following.entries()) {
      if (followSet.contains(userId)) {
        count += 1;
      };
    };
    count
  };

  // Count how many users the given userId follows
  func countFollowing(following : Map.Map<Nat, Set.Set<Nat>>, userId : Nat) : Nat {
    switch (following.get(userId)) {
      case null 0;
      case (?set) set.size();
    }
  };

  // Sum all positive credit transactions for a user
  func computeTotalCreditsEarned(
    credits : Map.Map<Nat, CreditTypes.UserCredits>,
    userId : Nat,
  ) : Nat {
    // Use current balance as proxy — credit lib owns transaction history
    // We use the balance stored in UserCredits as the best available signal
    switch (credits.get(userId)) {
      case null 0;
      case (?uc) uc.balance;
    }
  };

  public func getPublicProfile(
    users : Map.Map<Text, User>,
    videos : List.List<Video>,
    credits : Map.Map<Nat, CreditTypes.UserCredits>,
    following : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
  ) : ?PublicProfile {
    let maybeUser = users.values().find(func(u) { u.id == userId });
    switch (maybeUser) {
      case null null;
      case (?u) {
        let totalUploads = videos.filter(func(v) {
          v.creatorId == userId and not v.isDeleted
        }).size();

        let totalCreditsEarned = computeTotalCreditsEarned(credits, userId);
        let level = computeLevel(totalCreditsEarned);
        let badges = computeBadges(level);
        let followersCount = countFollowers(following, userId);
        let followingCount = countFollowing(following, userId);

        ?{
          username = u.username;
          level;
          badges;
          totalUploads;
          totalCreditsEarned;
          followersCount;
          followingCount;
        }
      };
    }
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

  public func getUserPublic(
    users : Map.Map<Text, User>,
    userId : Nat,
  ) : ?User_Public {
    switch (users.values().find(func(u) { u.id == userId })) {
      case null null;
      case (?u) ?toPublic(u);
    }
  };
};
