import Common "common";

module {
  public type UserId = Common.UserId;
  public type Timestamp = Common.Timestamp;

  public type User = {
    id : UserId;
    username : Text;
    passwordHash : Text;
    age : Nat;
    role : { #user; #admin };
    createdAt : Timestamp;
    lastLoginAt : Timestamp;
    isBanned : Bool;
    profileColor : Text;
    securityQuestion : ?Text;
    securityAnswer : ?Text;
  };

  public type User_Public = {
    id : UserId;
    username : Text;
    age : Nat;
    role : { #user; #admin };
    createdAt : Timestamp;
    lastLoginAt : Timestamp;
    isBanned : Bool;
    profileColor : Text;
  };

  public type Session = {
    token : Text;
    userId : UserId;
    expiresAt : Timestamp;
  };
};
