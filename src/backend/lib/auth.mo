import Types "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Int "mo:core/Int";
import Char "mo:core/Char";
import Text "mo:core/Text";
import Nat32 "mo:core/Nat32";

module {
  public type User = Types.User;
  public type User_Public = Types.User_Public;
  public type Session = Types.Session;
  public type Result<T, E> = Common.Result<T, E>;

  // ── Hex helpers ──────────────────────────────────────────────────────────────

  let HEX : [Text] = ["0","1","2","3","4","5","6","7","8","9","a","b","c","d","e","f"];

  func nibbleHex(n : Nat32) : Text {
    HEX[(n & 15).toNat()]
  };

  func nat32ToHex(n : Nat32) : Text {
    nibbleHex(n >> 28) # nibbleHex((n >> 24) & 15) #
    nibbleHex((n >> 20) & 15) # nibbleHex((n >> 16) & 15) #
    nibbleHex((n >> 12) & 15) # nibbleHex((n >> 8) & 15) #
    nibbleHex((n >> 4) & 15) # nibbleHex(n & 15)
  };

  // ── Deterministic password hash (canister-native, no HTTP outcalls) ──────────
  // Multi-round polynomial hash producing 64-char hex string.
  // Deterministic: same input always produces same output.

  public func hashPassword(password : Text) : Text {
    let chars = password.toArray();
    let len = chars.size();

    // Eight independent hash lanes
    var h0 : Nat32 = 0x811c9dc5;
    var h1 : Nat32 = 0xdeadbeef;
    var h2 : Nat32 = 0xcafebabe;
    var h3 : Nat32 = 0x01000193;
    var h4 : Nat32 = 0x12345678;
    var h5 : Nat32 = 0xabcdef01;
    var h6 : Nat32 = 0x87654321;
    var h7 : Nat32 = 0xfedcba98;

    // Forward pass
    var i = 0;
    while (i < len) {
      let c : Nat32 = chars[i].toNat32();
      h0 := (h0 ^ c) *% 0x01000193;
      h1 := (h1 +% c) *% 0x9e3779b9;
      h2 := (h2 << 5 | h2 >> 27) ^ c;
      h3 := (h3 ^ (c << 3)) *% 0x27d4eb2f;
      h4 := h4 +% (c *% 0x6b573);
      h5 := (h5 ^ c) *% 0x403cbb9b;
      h6 := (h6 >> 3 | h6 << 29) +% c;
      h7 := (h7 *% 0x1b3) ^ c;
      i += 1;
    };

    // Reverse pass for better diffusion
    i := len;
    while (i > 0) {
      i -= 1;
      let c : Nat32 = chars[i].toNat32();
      h0 := (h0 +% h1) ^ c;
      h1 := (h1 *% 0x27d4eb2f) +% h2;
      h2 := (h2 << 13 | h2 >> 19) ^ h3;
      h3 := (h3 ^ h0) *% 0x9e3779b9;
      h4 := (h4 +% h5) ^ (c *% 0x1b3);
      h5 := (h5 *% 0x403cbb9b) ^ h6;
      h6 := (h6 >> 7 | h6 << 25) +% h7;
      h7 := (h7 ^ h4) *% 0x01000193;
    };

    // Final mix
    h0 := h0 ^ h4;
    h1 := h1 ^ h5;
    h2 := h2 ^ h6;
    h3 := h3 ^ h7;
    h4 := h4 *% 0x27d4eb2f ^ h0;
    h5 := h5 *% 0x9e3779b9 ^ h1;
    h6 := h6 *% 0x403cbb9b ^ h2;
    h7 := h7 *% 0x01000193 ^ h3;

    nat32ToHex(h0) # nat32ToHex(h1) # nat32ToHex(h2) # nat32ToHex(h3) #
    nat32ToHex(h4) # nat32ToHex(h5) # nat32ToHex(h6) # nat32ToHex(h7)
  };

  // ── Token generation ─────────────────────────────────────────────────────────
  // 64-char hex token seeded from current nanosecond timestamp.

  public func generateToken() : Text {
    let t = Time.now();
    let seed : Nat32 = Nat32.fromNat(Int.abs(t) % 0x100000000);

    var a : Nat32 = seed ^ 0x811c9dc5;
    var b : Nat32 = seed *% 0x01000193;
    var c : Nat32 = (seed << 16) | (seed >> 16);
    var d : Nat32 = seed ^ 0xdeadbeef;
    var e : Nat32 = seed +% 0xcafebabe;
    var f : Nat32 = seed *% 0x9e3779b9;
    var g : Nat32 = (seed >> 8) ^ 0x12345678;
    var h : Nat32 = seed ^ (seed << 7);

    // Mix rounds
    a := a *% 0x27d4eb2f ^ b;
    b := b << 11 | b >> 21;
    c := c ^ (a +% d);
    d := d *% 0x403cbb9b ^ c;
    e := e ^ (f << 3);
    f := (f +% g) *% 0x1b873593;
    g := g ^ (h >> 5);
    h := h *% 0xe6546b64 ^ e;

    // Second round
    a := a ^ g;
    b := b *% 0x27d4eb2f;
    c := c +% h;
    d := d ^ (a << 7);
    e := e *% 0x01000193 ^ d;
    f := f ^ (b >> 3);
    g := g +% (c *% 0x9e3779b9);
    h := h ^ (d +% e);

    nat32ToHex(a) # nat32ToHex(b) # nat32ToHex(c) # nat32ToHex(d) #
    nat32ToHex(e) # nat32ToHex(f) # nat32ToHex(g) # nat32ToHex(h)
  };

  // ── Conversion ───────────────────────────────────────────────────────────────

  public func toPublic(user : User) : User_Public {
    {
      id = user.id;
      username = user.username;
      age = user.age;
      role = user.role;
      createdAt = user.createdAt;
      lastLoginAt = user.lastLoginAt;
      isBanned = user.isBanned;
      profileColor = user.profileColor;
    }
  };

  // ── Validation helpers ────────────────────────────────────────────────────────

  func isValidUsernameChar(ch : Char) : Bool {
    let n = ch.toNat32();
    // a-z, A-Z, 0-9, underscore
    (n >= 97 and n <= 122) or (n >= 65 and n <= 90) or (n >= 48 and n <= 57) or n == 95
  };

  func isValidUsername(username : Text) : Bool {
    let len = username.size();
    if (len < 3 or len > 30) return false;
    let arr = username.toArray();
    var i = 0;
    while (i < arr.size()) {
      if (not isValidUsernameChar(arr[i])) return false;
      i += 1;
    };
    true
  };

  // ── Session helpers ───────────────────────────────────────────────────────────

  // 7 days in nanoseconds
  let SESSION_TTL : Int = 604_800_000_000_000;

  func findSession(sessions : List.List<Session>, token : Text) : ?Session {
    sessions.find(func(s : Session) : Bool { s.token == token })
  };

  // ── Public API ────────────────────────────────────────────────────────────────

  public func register(
    users : Map.Map<Text, User>,
    sessions : List.List<Session>,
    nextId : Nat,
    username : Text,
    password : Text,
    age : Nat,
    securityQuestion : ?Text,
    securityAnswer : ?Text,
  ) : Result<Text, Text> {
    if (not isValidUsername(username)) {
      return #err("Username must be 3-30 characters (letters, numbers, underscore only)");
    };
    if (age < 13) {
      return #err("You must be at least 13 years old to register");
    };
    if (password.size() < 8) {
      return #err("Password must be at least 8 characters");
    };
    let key = username.toLower();
    if (users.containsKey(key)) {
      return #err("Username already taken");
    };
    let now = Time.now();
    let user : User = {
      id = nextId;
      username = username;
      passwordHash = hashPassword(password);
      age = age;
      role = #user;
      createdAt = now;
      lastLoginAt = now;
      isBanned = false;
      profileColor = "#8B5CF6";
      securityQuestion = securityQuestion;
      securityAnswer = securityAnswer;
    };
    users.add(key, user);
    let token = generateToken();
    sessions.add({ token = token; userId = nextId; expiresAt = now + SESSION_TTL });
    #ok(token)
  };

  public func login(
    users : Map.Map<Text, User>,
    sessions : List.List<Session>,
    username : Text,
    password : Text,
  ) : Result<Text, Text> {
    switch (users.get(username.toLower())) {
      case null { #err("Invalid username or password") };
      case (?user) {
        if (user.isBanned) return #err("This account has been banned");
        if (hashPassword(password) != user.passwordHash) return #err("Invalid username or password");
        let now = Time.now();
        users.add(username.toLower(), { user with lastLoginAt = now });
        let token = generateToken();
        sessions.add({ token = token; userId = user.id; expiresAt = now + SESSION_TTL });
        #ok(token)
      };
    }
  };

  public func logout(
    sessions : List.List<Session>,
    token : Text,
  ) : Result<(), Text> {
    switch (sessions.findIndex(func(s : Session) : Bool { s.token == token })) {
      case null { #err("Session not found") };
      case (?idx) {
        let sz = sessions.size();
        if (sz == 0) { return #err("Session not found") };
        let last : Nat = sz - 1 : Nat;
        if (idx != last) {
          sessions.put(idx, sessions.at(last));
        };
        ignore sessions.removeLast();
        #ok(())
      };
    }
  };

  public func getMe(
    users : Map.Map<Text, User>,
    sessions : List.List<Session>,
    token : Text,
  ) : Result<User_Public, Text> {
    switch (validateSession(sessions, token)) {
      case (#err(e)) { #err(e) };
      case (#ok(userId)) {
        switch (users.entries().find(func((_, u) : (Text, User)) : Bool { u.id == userId })) {
          case null { #err("User not found") };
          case (?(_, user)) { #ok(toPublic(user)) };
        }
      };
    }
  };

  public func changePassword(
    users : Map.Map<Text, User>,
    sessions : List.List<Session>,
    token : Text,
    oldPassword : Text,
    newPassword : Text,
  ) : Result<(), Text> {
    switch (validateSession(sessions, token)) {
      case (#err(e)) { #err(e) };
      case (#ok(userId)) {
        switch (users.entries().find(func((_, u) : (Text, User)) : Bool { u.id == userId })) {
          case null { #err("User not found") };
          case (?(key, user)) {
            if (hashPassword(oldPassword) != user.passwordHash) return #err("Old password is incorrect");
            if (newPassword.size() < 8) return #err("New password must be at least 8 characters");
            users.add(key, { user with passwordHash = hashPassword(newPassword) });
            #ok(())
          };
        }
      };
    }
  };

  public func validateSession(
    sessions : List.List<Session>,
    token : Text,
  ) : Result<Nat, Text> {
    switch (findSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?session) {
        if (Time.now() > session.expiresAt) #err("Session expired")
        else #ok(session.userId)
      };
    }
  };
};
