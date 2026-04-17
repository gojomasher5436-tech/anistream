module {
  public type UserId = Nat;
  public type Timestamp = Int;
  public type Result<T, E> = { #ok : T; #err : E };
};
