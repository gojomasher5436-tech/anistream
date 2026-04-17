import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type AdminAction = {
    id : Nat;
    adminId : UserId;
    action : Text;
    targetId : Nat;
    targetType : Text;
    createdAt : Timestamp;
  };
};
