import CreditLib "../lib/credit";
import CreditTypes "../types/credit";
import AuthTypes "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";

mixin (
  credits : Map.Map<Nat, CreditTypes.UserCredits>,
  transactions : List.List<CreditTypes.CreditTransaction>,
  missions : Map.Map<Nat, CreditTypes.UserMissions>,
  sessions : List.List<AuthTypes.Session>,
) {
  // ── session helper ────────────────────────────────────────────────────────

  func resolveSession(token : Text) : Common.Result<Nat, Text> {
    let now = Time.now();
    switch (sessions.find(func(s : AuthTypes.Session) : Bool { s.token == token })) {
      case (?s) {
        if (s.expiresAt < now) #err("Session expired")
        else #ok(s.userId);
      };
      case null #err("Invalid session token");
    };
  };

  // ── public endpoints ──────────────────────────────────────────────────────

  public shared func getUserCredits(token : Text) : async Common.Result<Nat, Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) #ok(CreditLib.getUserCredits(credits, userId));
    };
  };

  public query func getUserBalance(userId : Nat) : async Nat {
    CreditLib.getUserCredits(credits, userId);
  };

  public shared func awardCredits(
    token : Text,
    amount : Nat,
    reason : Text,
  ) : async Common.Result<(), Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) {
        let txId = transactions.size() + 1;
        CreditLib.awardCredits(credits, transactions, txId, userId, amount, reason);
      };
    };
  };

  public shared func spendCredits(
    token : Text,
    amount : Nat,
    reason : Text,
  ) : async Common.Result<(), Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) {
        let txId = transactions.size() + 1;
        CreditLib.spendCredits(credits, transactions, txId, userId, amount, reason);
      };
    };
  };

  public shared func claimDailyLogin(token : Text) : async Common.Result<Nat, Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) {
        let txId = transactions.size() + 1;
        CreditLib.claimDailyLogin(credits, transactions, txId, userId);
      };
    };
  };

  public shared func getTransactionHistory(
    token : Text
  ) : async Common.Result<[CreditTypes.CreditTransaction], Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) #ok(CreditLib.getTransactionHistory(transactions, userId));
    };
  };

  public shared func getDailyMissions(
    token : Text
  ) : async Common.Result<[CreditTypes.DailyMission], Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) #ok(CreditLib.getDailyMissions(missions, userId));
    };
  };

  public shared func getUserLevel(
    token : Text
  ) : async Common.Result<{ level : Nat; xp : Nat; badges : [Text] }, Text> {
    switch (resolveSession(token)) {
      case (#err(e)) #err(e);
      case (#ok(userId)) {
        let lvl = CreditLib.getUserLevel(credits, transactions, userId);
        #ok({ level = lvl.level; xp = lvl.xp; badges = lvl.badges });
      };
    };
  };
};
