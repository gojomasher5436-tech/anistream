import AuthLib "../lib/auth";
import AuthTypes "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";

mixin (
  users : Map.Map<Text, AuthTypes.User>,
  usersById : Map.Map<Nat, Text>,
  sessions : List.List<AuthTypes.Session>,
  nextUserId : Nat,
) {
  public shared func register(
    username : Text,
    password : Text,
    age : Nat,
    securityQuestion : ?Text,
    securityAnswer : ?Text,
  ) : async Common.Result<Text, Text> {
    // Derive next ID from current map size to avoid mutable counter capture issues
    let nextId = users.size() + 1;
    let result = AuthLib.register(users, sessions, nextId, username, password, age, securityQuestion, securityAnswer);
    switch (result) {
      case (#ok(token)) {
        // Register the id→username mapping
        usersById.add(nextId, username.toLower());
      };
      case (#err(_)) {};
    };
    result
  };

  public shared func login(
    username : Text,
    password : Text,
  ) : async Common.Result<Text, Text> {
    AuthLib.login(users, sessions, username, password)
  };

  public shared func logout(token : Text) : async Common.Result<(), Text> {
    AuthLib.logout(sessions, token)
  };

  public shared func getMe(token : Text) : async Common.Result<AuthTypes.User_Public, Text> {
    AuthLib.getMe(users, sessions, token)
  };

  public shared func changePassword(
    token : Text,
    oldPassword : Text,
    newPassword : Text,
  ) : async Common.Result<(), Text> {
    AuthLib.changePassword(users, sessions, token, oldPassword, newPassword)
  };

  public shared func validateSession(token : Text) : async Common.Result<Nat, Text> {
    AuthLib.validateSession(sessions, token)
  };
};
