import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type CreditTransaction = {
    id : Nat;
    userId : UserId;
    amount : Int;
    reason : Text;
    createdAt : Timestamp;
  };

  public type DailyMission = {
    id : Nat;
    description : Text;
    target : Nat;
    progress : Nat;
    completed : Bool;
    reward : Nat;
  };

  public type UserLevel = {
    level : Nat;
    xp : Nat;
    badges : [Text];
  };

  public type UserCredits = {
    userId : UserId;
    balance : Nat;
    lastDailyClaimAt : Timestamp;
    streakCount : Nat;
  };

  public type UserMissions = {
    missions : [DailyMission];
    lastGeneratedAt : Timestamp;
  };
};
