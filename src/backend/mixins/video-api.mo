import VideoLib "../lib/video";
import VideoTypes "../types/video";
import AuthTypes "../types/auth";
import Common "../types/common";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";

mixin (
  videos : List.List<VideoTypes.Video>,
  sessions : List.List<AuthTypes.Session>,
  watchlists : Map.Map<Nat, Set.Set<Nat>>,
  viewRecords : Map.Map<(Nat, Nat), VideoTypes.ViewRecord>,
) {
  public query func getVideos(
    genre : ?Text,
    sortBy : { #trending; #newest; #topRated },
    limit : Nat,
    offset : Nat,
  ) : async [VideoTypes.Video] {
    VideoLib.getVideos(videos, genre, sortBy, limit, offset)
  };

  public query func getVideoById(videoId : Nat) : async ?VideoTypes.Video {
    VideoLib.getVideoById(videos, videoId)
  };

  public shared func uploadVideo(
    token : Text,
    title : Text,
    description : Text,
    genre : Text,
    tags : [Text],
    videoUrl : Text,
    thumbnailUrl : Text,
    duration : Nat,
    isPremium : Bool,
  ) : async Common.Result<Nat, Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?creatorId) {
        let newId = videos.size() + 1;
        VideoLib.uploadVideo(
          videos, newId, creatorId,
          title, description, genre, tags,
          videoUrl, thumbnailUrl, duration, isPremium,
        )
      };
    }
  };

  public shared func deleteVideo(
    token : Text,
    videoId : Nat,
  ) : async Common.Result<(), Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?userId) {
        // Role defaults to #user; admin delete is handled by admin domain
        VideoLib.deleteVideo(videos, userId, #user, videoId)
      };
    }
  };

  public shared func recordView(
    token : Text,
    videoId : Nat,
    watchedSeconds : Nat,
  ) : async Common.Result<(), Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?userId) {
        VideoLib.recordView(videos, viewRecords, userId, videoId, watchedSeconds)
      };
    }
  };

  public query func searchVideos(
    searchQuery : Text,
    genre : ?Text,
    sortBy : { #trending; #newest; #topRated },
  ) : async [VideoTypes.Video] {
    VideoLib.searchVideos(videos, searchQuery, genre, sortBy)
  };

  public query func getCreatorVideos(creatorId : Nat) : async [VideoTypes.Video] {
    VideoLib.getCreatorVideos(videos, creatorId)
  };

  public shared func addToWatchlist(
    token : Text,
    videoId : Nat,
  ) : async Common.Result<(), Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?userId) {
        VideoLib.addToWatchlist(watchlists, userId, videoId)
      };
    }
  };

  public shared func removeFromWatchlist(
    token : Text,
    videoId : Nat,
  ) : async Common.Result<(), Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?userId) {
        VideoLib.removeFromWatchlist(watchlists, userId, videoId)
      };
    }
  };

  public shared func getWatchlist(token : Text) : async Common.Result<[VideoTypes.Video], Text> {
    switch (VideoLib.resolveSession(sessions, token)) {
      case null { #err("Invalid or expired session") };
      case (?userId) {
        VideoLib.getWatchlist(videos, watchlists, userId)
      };
    }
  };
};
