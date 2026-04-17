import Types "../types/video";
import AuthTypes "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";
import Int "mo:core/Int";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

module {
  public type Video = Types.Video;
  public type SortBy = Types.SortBy;
  public type Result<T, E> = Common.Result<T, E>;

  // ── helpers ────────────────────────────────────────────────────────────────

  func pairCompare(a : (Nat, Nat), b : (Nat, Nat)) : { #less; #equal; #greater } {
    let c0 = Nat.compare(a.0, b.0);
    if (c0 != #equal) c0 else Nat.compare(a.1, b.1)
  };

  func videoScore(v : Video) : Int {
    v.likeCount - v.dislikeCount.toInt()
  };

  func sortVideos(arr : [Video], sortBy : SortBy) : [Video] {
    switch (sortBy) {
      case (#trending) {
        arr.sort(func(a, b) {
          if (a.viewCount > b.viewCount) #less
          else if (a.viewCount < b.viewCount) #greater
          else #equal
        })
      };
      case (#newest) {
        arr.sort(func(a, b) {
          Int.compare(b.uploadedAt, a.uploadedAt)
        })
      };
      case (#topRated) {
        arr.sort(func(a, b) {
          let sa = videoScore(a);
          let sb = videoScore(b);
          if (sa > sb) #less else if (sa < sb) #greater else #equal
        })
      };
    }
  };

  func sessionUserId(
    sessions : List.List<AuthTypes.Session>,
    token : Text,
  ) : ?Nat {
    switch (sessions.find(func(s : AuthTypes.Session) : Bool { s.token == token })) {
      case (?s) {
        let now : Int = Time.now();
        if (s.expiresAt > now) ?s.userId else null
      };
      case null null;
    }
  };

  // ── public API ─────────────────────────────────────────────────────────────

  public func getVideos(
    videos : List.List<Video>,
    genre : ?Text,
    sortBy : SortBy,
    limit : Nat,
    offset : Nat,
  ) : [Video] {
    let active = videos.filter(func(v : Video) : Bool {
      if (v.isDeleted) return false;
      switch (genre) {
        case (?g) v.genre == g;
        case null true;
      }
    });
    let arr = active.toArray();
    let sorted = sortVideos(arr, sortBy);
    let total = sorted.size();
    if (offset >= total) return [];
    let endIdx = if (offset + limit > total) total else offset + limit;
    sorted.sliceToArray(offset.toInt(), endIdx.toInt())
  };

  public func getVideoById(
    videos : List.List<Video>,
    videoId : Nat,
  ) : ?Video {
    videos.find(func(v : Video) : Bool { v.id == videoId and not v.isDeleted })
  };

  public func uploadVideo(
    videos : List.List<Video>,
    nextId : Nat,
    creatorId : Nat,
    title : Text,
    description : Text,
    genre : Text,
    tags : [Text],
    videoUrl : Text,
    thumbnailUrl : Text,
    duration : Nat,
    isPremium : Bool,
  ) : Result<Nat, Text> {
    let video : Video = {
      id = nextId;
      title;
      description;
      genre;
      tags;
      creatorId;
      videoUrl;
      thumbnailUrl;
      viewCount = 0;
      likeCount = 0;
      dislikeCount = 0;
      uploadedAt = Time.now();
      isPremium;
      isDeleted = false;
      duration;
    };
    videos.add(video);
    #ok(nextId)
  };

  public func deleteVideo(
    videos : List.List<Video>,
    requestorId : Nat,
    requestorRole : { #user; #admin },
    videoId : Nat,
  ) : Result<(), Text> {
    switch (videos.findIndex(func(v : Video) : Bool { v.id == videoId and not v.isDeleted })) {
      case null { #err("Video not found") };
      case (?idx) {
        let v = videos.at(idx);
        switch (requestorRole) {
          case (#admin) {};
          case (#user) {
            if (v.creatorId != requestorId) return #err("Not authorized");
          };
        };
        videos.put(idx, { v with isDeleted = true });
        #ok(())
      };
    }
  };

  public func recordView(
    videos : List.List<Video>,
    viewRecords : Map.Map<(Nat, Nat), Types.ViewRecord>,
    userId : Nat,
    videoId : Nat,
    watchedSeconds : Nat,
  ) : Result<(), Text> {
    if (watchedSeconds < 300) return #err("Must watch at least 5 minutes");

    switch (videos.findIndex(func(v : Video) : Bool { v.id == videoId and not v.isDeleted })) {
      case null { #err("Video not found") };
      case (?idx) {
        let now : Int = Time.now();
        let cooldown : Int = 86_400_000_000_000; // 24h in nanoseconds
        switch (viewRecords.get(pairCompare, (userId, videoId))) {
          case (?rec) {
            if (now - rec.lastViewedAt < cooldown) return #err("Cooldown active");
          };
          case null {};
        };
        viewRecords.add(pairCompare, (userId, videoId), { userId; videoId; lastViewedAt = now });
        let v = videos.at(idx);
        videos.put(idx, { v with viewCount = v.viewCount + 1 });
        #ok(())
      };
    }
  };

  public func searchVideos(
    videos : List.List<Video>,
    searchQuery : Text,
    genre : ?Text,
    sortBy : SortBy,
  ) : [Video] {
    let q = searchQuery.toLower();
    let matched = videos.filter(func(v : Video) : Bool {
      if (v.isDeleted) return false;
      switch (genre) {
        case (?g) { if (v.genre != g) return false };
        case null {};
      };
      let inTitle = v.title.toLower().contains(#text q);
      let inGenre = v.genre.toLower().contains(#text q);
      let inTags = v.tags.any(func(t : Text) : Bool { t.toLower().contains(#text q) });
      inTitle or inGenre or inTags
    });
    sortVideos(matched.toArray(), sortBy)
  };

  public func getCreatorVideos(
    videos : List.List<Video>,
    creatorId : Nat,
  ) : [Video] {
    videos.filter(func(v : Video) : Bool {
      v.creatorId == creatorId and not v.isDeleted
    }).toArray()
  };

  public func addToWatchlist(
    watchlists : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
    videoId : Nat,
  ) : Result<(), Text> {
    switch (watchlists.get(userId)) {
      case (?wl) { wl.add(videoId) };
      case null {
        let wl = Set.empty<Nat>();
        wl.add(videoId);
        watchlists.add(userId, wl);
      };
    };
    #ok(())
  };

  public func removeFromWatchlist(
    watchlists : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
    videoId : Nat,
  ) : Result<(), Text> {
    switch (watchlists.get(userId)) {
      case (?wl) { wl.remove(videoId); #ok(()) };
      case null { #ok(()) };
    }
  };

  public func getWatchlist(
    videos : List.List<Video>,
    watchlists : Map.Map<Nat, Set.Set<Nat>>,
    userId : Nat,
  ) : Result<[Video], Text> {
    switch (watchlists.get(userId)) {
      case null { #ok([]) };
      case (?wl) {
        let result = videos.filter(func(v : Video) : Bool {
          not v.isDeleted and wl.contains(v.id)
        });
        #ok(result.toArray())
      };
    }
  };

  public func resolveSession(
    sessions : List.List<AuthTypes.Session>,
    token : Text,
  ) : ?Nat {
    sessionUserId(sessions, token)
  };
};
