import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type Comment = {
    id : Nat;
    videoId : Nat;
    userId : UserId;
    username : Text;
    body : Text;
    parentId : ?Nat;
    likeCount : Int;
    createdAt : Timestamp;
    isDeleted : Bool;
  };

  public type Notification = {
    id : Nat;
    userId : UserId;
    notifType : Text;
    message : Text;
    link : Text;
    isRead : Bool;
    createdAt : Timestamp;
  };

  public type VideoVote = {
    userId : UserId;
    videoId : Nat;
    isLike : Bool;
  };
};
