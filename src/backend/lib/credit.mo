import Types "../types/credit";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Time "mo:core/Time";
import Order "mo:core/Order";

module {
  public type CreditTransaction = Types.CreditTransaction;
  public type DailyMission = Types.DailyMission;
  public type UserMissions = Types.UserMissions;
  public type UserCredits = Types.UserCredits;
  public type UserLevel = Types.UserLevel;
  public type Result<T, E> = Common.Result<T, E>;

  let ONE_DAY_NS : Int = 86_400_000_000_000;

  // ── helpers ──────────────────────────────────────────────────────────────

  func getOrInitCredits(
    credits : Map.Map<Nat, UserCredits>,
    userId : Nat,
  ) : UserCredits {
    switch (credits.get(userId)) {
      case (?uc) uc;
      case null {
        { userId; balance = 0; lastDailyClaimAt = 0; streakCount = 0 };
      };
    };
  };

  func recordTx(
    transactions : List.List<CreditTransaction>,
    txId : Nat,
    userId : Nat,
    amount : Int,
    reason : Text,
  ) {
    transactions.add({
      id = txId;
      userId;
      amount;
      reason;
      createdAt = Time.now();
    });
  };

  // ── public API ────────────────────────────────────────────────────────────

  public func getUserCredits(
    credits : Map.Map<Nat, UserCredits>,
    userId : Nat,
  ) : Nat {
    switch (credits.get(userId)) {
      case (?uc) uc.balance;
      case null 0;
    };
  };

  public func awardCredits(
    credits : Map.Map<Nat, UserCredits>,
    transactions : List.List<CreditTransaction>,
    nextTxId : Nat,
    userId : Nat,
    amount : Nat,
    reason : Text,
  ) : Result<(), Text> {
    let uc = getOrInitCredits(credits, userId);
    credits.add(userId, { uc with balance = uc.balance + amount });
    recordTx(transactions, nextTxId, userId, amount.toInt(), reason);
    #ok(());
  };

  public func spendCredits(
    credits : Map.Map<Nat, UserCredits>,
    transactions : List.List<CreditTransaction>,
    nextTxId : Nat,
    userId : Nat,
    amount : Nat,
    reason : Text,
  ) : Result<(), Text> {
    let uc = getOrInitCredits(credits, userId);
    if (uc.balance < amount) {
      return #err("Insufficient credits");
    };
    credits.add(userId, { uc with balance = uc.balance - amount : Nat });
    recordTx(transactions, nextTxId, userId, -amount.toInt(), reason);
    #ok(());
  };

  public func claimDailyLogin(
    credits : Map.Map<Nat, UserCredits>,
    transactions : List.List<CreditTransaction>,
    nextTxId : Nat,
    userId : Nat,
  ) : Result<Nat, Text> {
    let now = Time.now();
    let uc = getOrInitCredits(credits, userId);
    if (now - uc.lastDailyClaimAt < ONE_DAY_NS) {
      return #err("Daily login already claimed");
    };
    let baseReward : Nat = 5;
    let newStreak = uc.streakCount + 1;
    // Determine bonus credits for streak milestones
    let bonus : Nat = if (newStreak == 100) 100
      else if (newStreak == 30) 50
      else if (newStreak == 7) 25
      else 0;
    let total = baseReward + bonus;
    let newBalance = uc.balance + total;
    credits.add(userId, {
      uc with
      balance = newBalance;
      lastDailyClaimAt = now;
      streakCount = newStreak;
    });
    recordTx(transactions, nextTxId, userId, total.toInt(), "Daily Login Reward");
    #ok(total);
  };

  public func getTransactionHistory(
    transactions : List.List<CreditTransaction>,
    userId : Nat,
  ) : [CreditTransaction] {
    let userTxs = transactions.filter(func(tx : CreditTransaction) : Bool {
      tx.userId == userId
    });
    let arr = userTxs.toArray();
    // Sort descending by createdAt
    arr.sort(func(a : CreditTransaction, b : CreditTransaction) : Order.Order {
      if (b.createdAt > a.createdAt) #less
      else if (b.createdAt < a.createdAt) #greater
      else #equal
    });
  };

  public func getDailyMissions(
    missions : Map.Map<Nat, UserMissions>,
    userId : Nat,
  ) : [DailyMission] {
    let now = Time.now();
    switch (missions.get(userId)) {
      case (?um) {
        if (now - um.lastGeneratedAt < ONE_DAY_NS) {
          return um.missions;
        };
      };
      case null {};
    };
    // Generate fresh missions
    let fresh : [DailyMission] = [
      { id = 1; description = "Watch 1 video today"; target = 1; progress = 0; completed = false; reward = 5 },
      { id = 2; description = "Upload a video"; target = 1; progress = 0; completed = false; reward = 10 },
      { id = 3; description = "Comment on 2 videos"; target = 2; progress = 0; completed = false; reward = 5 },
    ];
    missions.add(userId, { missions = fresh; lastGeneratedAt = now });
    fresh;
  };

  public func getUserLevel(
    _credits : Map.Map<Nat, UserCredits>,
    transactions : List.List<CreditTransaction>,
    userId : Nat,
  ) : UserLevel {
    // XP = sum of all positive (earned) credit amounts for this user
    let xp : Nat = transactions.foldLeft<Nat, CreditTransaction>(
      0,
      func(acc : Nat, tx : CreditTransaction) : Nat {
        if (tx.userId == userId and tx.amount > 0) {
          acc + tx.amount.toNat()
        } else acc;
      },
    );
    let level = xp / 100;
    let badges : [Text] = [
        if (xp >= 100) "Beginner" else "",
        if (xp >= 500) "Watcher" else "",
        if (xp >= 1000) "Creator" else "",
        if (xp >= 5000) "Pro" else "",
        if (xp >= 10000) "Legend" else "",
      ].filter(func(b : Text) : Bool { b != "" });
    { level; xp; badges };
  };

  public func adminAdjustCredits(
    credits : Map.Map<Nat, UserCredits>,
    transactions : List.List<CreditTransaction>,
    nextTxId : Nat,
    userId : Nat,
    amount : Int,
  ) : Result<(), Text> {
    let uc = getOrInitCredits(credits, userId);
    if (amount < 0) {
      let deduct = (-amount).toNat();
      if (uc.balance < deduct) {
        return #err("Insufficient credits for admin deduction");
      };
      credits.add(userId, { uc with balance = uc.balance - deduct : Nat });
    } else {
      credits.add(userId, { uc with balance = uc.balance + amount.toNat() });
    };
    recordTx(transactions, nextTxId, userId, amount, "Admin Adjustment");
    #ok(());
  };
};
