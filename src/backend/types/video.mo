import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type Video = {
    id : Nat;
    title : Text;
    description : Text;
    genre : Text;
    tags : [Text];
    creatorId : UserId;
    videoUrl : Text;
    thumbnailUrl : Text;
    viewCount : Nat;
    likeCount : Int;
    dislikeCount : Nat;
    uploadedAt : Timestamp;
    isPremium : Bool;
    isDeleted : Bool;
    duration : Nat;
  };

  public type SortBy = { #trending; #newest; #topRated };

  public type ViewRecord = {
    userId : UserId;
    videoId : Nat;
    lastViewedAt : Timestamp;
  };
};
