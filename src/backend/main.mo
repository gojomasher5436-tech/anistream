import AuthTypes "types/auth";
import VideoTypes "types/video";
import CreditTypes "types/credit";
import SocialTypes "types/social";
import AdminTypes "types/admin";
import AuthMixin "mixins/auth-api";
import VideoMixin "mixins/video-api";
import CreditMixin "mixins/credit-api";
import SocialMixin "mixins/social-api";
import AdminMixin "mixins/admin-api";
import ProfileMixin "mixins/profile-api";
import AuthLib "lib/auth";
import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";

actor {
  // Auth state
  let users : Map.Map<Text, AuthTypes.User> = Map.empty();
  let usersById : Map.Map<Nat, Text> = Map.empty();
  let sessions : List.List<AuthTypes.Session> = List.empty();
  var nextUserId : Nat = 4; // starts after 3 seed users

  // Seed 3 demo users (password = "demo123")
  do {
    let demoHash = AuthLib.hashPassword("demo123");
    let seed1 : AuthTypes.User = { id = 1; username = "sakura_creator"; passwordHash = demoHash; age = 20; role = #admin; createdAt = 0; lastLoginAt = 0; isBanned = false; profileColor = "#8B5CF6"; securityQuestion = null; securityAnswer = null };
    let seed2 : AuthTypes.User = { id = 2; username = "naruto_fan";     passwordHash = demoHash; age = 17; role = #user;  createdAt = 0; lastLoginAt = 0; isBanned = false; profileColor = "#3B82F6"; securityQuestion = null; securityAnswer = null };
    let seed3 : AuthTypes.User = { id = 3; username = "mikan_studio";   passwordHash = demoHash; age = 22; role = #user;  createdAt = 0; lastLoginAt = 0; isBanned = false; profileColor = "#EC4899"; securityQuestion = null; securityAnswer = null };
    users.add("sakura_creator", seed1);
    users.add("naruto_fan",     seed2);
    users.add("mikan_studio",   seed3);
    usersById.add(1, "sakura_creator");
    usersById.add(2, "naruto_fan");
    usersById.add(3, "mikan_studio");
  };

  // Video state
  let videos : List.List<VideoTypes.Video> = List.empty();
  let watchlists : Map.Map<Nat, Set.Set<Nat>> = Map.empty();
  let viewRecords : Map.Map<(Nat, Nat), VideoTypes.ViewRecord> = Map.empty();
  var nextVideoId : Nat = 9;

  // Seed 8 anime entries
  do {
    videos.add({ id = 1; title = "Attack on Titan - Episode 1"; description = "Humanity fights for survival against giant humanoid creatures"; genre = "Action"; tags = ["shounen", "dark", "giants"]; creatorId = 1; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400"; viewCount = 125000; likeCount = 9800; dislikeCount = 120; uploadedAt = 1700000000000000000; isPremium = false; isDeleted = false; duration = 1440 });
    videos.add({ id = 2; title = "My Hero Academia - Rise of Deku"; description = "A boy born without powers dreams of becoming the greatest hero"; genre = "Action"; tags = ["shounen", "heroes", "powers"]; creatorId = 1; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1541562232579-512a21360020?w=400"; viewCount = 98000; likeCount = 8200; dislikeCount = 95; uploadedAt = 1705000000000000000; isPremium = false; isDeleted = false; duration = 1380 });
    videos.add({ id = 3; title = "Demon Slayer - Tanjiro's Journey"; description = "A young demon slayer seeks to cure his sister and avenge his family"; genre = "Action"; tags = ["shounen", "demons", "sword"]; creatorId = 2; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1518655048521-f130df041f66?w=400"; viewCount = 210000; likeCount = 18500; dislikeCount = 180; uploadedAt = 1702000000000000000; isPremium = false; isDeleted = false; duration = 1320 });
    videos.add({ id = 4; title = "Your Lie in April - Kousei"; description = "A piano prodigy rediscovers music through a free-spirited violinist"; genre = "Drama"; tags = ["romance", "music", "emotional"]; creatorId = 3; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400"; viewCount = 75000; likeCount = 7100; dislikeCount = 55; uploadedAt = 1698000000000000000; isPremium = true; isDeleted = false; duration = 1440 });
    videos.add({ id = 5; title = "Kaguya-sama: Love is War"; description = "Two student council officers battle to make the other confess love first"; genre = "Comedy"; tags = ["romance", "comedy", "school"]; creatorId = 3; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400"; viewCount = 88000; likeCount = 8900; dislikeCount = 70; uploadedAt = 1706000000000000000; isPremium = false; isDeleted = false; duration = 1380 });
    videos.add({ id = 6; title = "A Silent Voice"; description = "A boy who bullied a deaf girl seeks redemption years later"; genre = "Drama"; tags = ["disability", "redemption", "friendship"]; creatorId = 1; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400"; viewCount = 62000; likeCount = 6300; dislikeCount = 30; uploadedAt = 1695000000000000000; isPremium = true; isDeleted = false; duration = 7200 });
    videos.add({ id = 7; title = "Spy x Family - Operation Strix"; description = "A spy must create a fake family to infiltrate an elite academy"; genre = "Comedy"; tags = ["family", "spy", "comedy"]; creatorId = 2; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=400"; viewCount = 145000; likeCount = 12000; dislikeCount = 100; uploadedAt = 1710000000000000000; isPremium = false; isDeleted = false; duration = 1320 });
    videos.add({ id = 8; title = "Violet Evergarden - Letters of Life"; description = "A former soldier learns emotions while writing letters for others"; genre = "Slice of Life"; tags = ["emotional", "war", "letters"]; creatorId = 3; videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; thumbnailUrl = "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?w=400"; viewCount = 55000; likeCount = 5800; dislikeCount = 25; uploadedAt = 1700500000000000000; isPremium = false; isDeleted = false; duration = 1440 });
  };

  // Credit state
  let credits : Map.Map<Nat, CreditTypes.UserCredits> = Map.empty();
  let transactions : List.List<CreditTypes.CreditTransaction> = List.empty();
  let missions : Map.Map<Nat, CreditTypes.UserMissions> = Map.empty();
  var nextTxId : Nat = 1;

  // Seed demo credits
  // User IDs: sakura_creator=1, naruto_fan=2, mikan_studio=3
  do {
    // sakura_creator: 2500 credits, 4800 XP
    credits.add(1, { userId = 1; balance = 2500; lastDailyClaimAt = 0; streakCount = 0 });
    transactions.add({ id = nextTxId; userId = 1; amount = 4800; reason = "Seed XP"; createdAt = 0 });
    nextTxId += 1;
    // naruto_fan: 800 credits, 1200 XP
    credits.add(2, { userId = 2; balance = 800; lastDailyClaimAt = 0; streakCount = 0 });
    transactions.add({ id = nextTxId; userId = 2; amount = 1200; reason = "Seed XP"; createdAt = 0 });
    nextTxId += 1;
    // mikan_studio: 1500 credits, 2900 XP
    credits.add(3, { userId = 3; balance = 1500; lastDailyClaimAt = 0; streakCount = 0 });
    transactions.add({ id = nextTxId; userId = 3; amount = 2900; reason = "Seed XP"; createdAt = 0 });
    nextTxId += 1;
  };

  // Social state
  let comments : List.List<SocialTypes.Comment> = List.empty();
  let notifications : List.List<SocialTypes.Notification> = List.empty();
  let following : Map.Map<Nat, Set.Set<Nat>> = Map.empty();
  let videoVotes : Map.Map<(Nat, Nat), SocialTypes.VideoVote> = Map.empty();
  var nextCommentId : Nat = 1;
  var nextNotifId : Nat = 1;

  // Seed demo comments and notifications (6 comments + 2 notifs)
  do {
    let baseTime : Int = 1_700_000_000_000_000_000;
    // 3 top-level comments on video 1
    comments.add({ id = 1; videoId = 1; userId = 1; username = "sakura_creator"; body = "This is one of the best episodes I've ever seen! The animation quality is insane."; parentId = null; likeCount = 12; createdAt = baseTime - 3_600_000_000_000; isDeleted = false });
    comments.add({ id = 2; videoId = 1; userId = 2; username = "naruto_fan"; body = "The OST in this scene gives me chills every single time. Chef's kiss 🔥"; parentId = null; likeCount = 8; createdAt = baseTime - 2_400_000_000_000; isDeleted = false });
    comments.add({ id = 3; videoId = 1; userId = 3; username = "mikan_studio"; body = "I've been waiting for this arc for years. Worth every second!"; parentId = null; likeCount = 5; createdAt = baseTime - 1_200_000_000_000; isDeleted = false });
    // 1 reply on video 1 (reply to comment 1)
    comments.add({ id = 4; videoId = 1; userId = 2; username = "naruto_fan"; body = "Totally agree! The studio really outdid themselves this season."; parentId = ?1; likeCount = 3; createdAt = baseTime - 600_000_000_000; isDeleted = false });
    // 2 comments on video 3
    comments.add({ id = 5; videoId = 3; userId = 2; username = "naruto_fan"; body = "The plot twist at the end had my jaw on the floor. Didn't see it coming!"; parentId = null; likeCount = 20; createdAt = baseTime - 7_200_000_000_000; isDeleted = false });
    comments.add({ id = 6; videoId = 3; userId = 3; username = "mikan_studio"; body = "Top 3 anime of the year for me. The character development is phenomenal."; parentId = null; likeCount = 15; createdAt = baseTime - 3_000_000_000_000; isDeleted = false });
    nextCommentId := 7;
    // 2 demo notifications for user 1
    notifications.add({ id = 1; userId = 1; notifType = "new_upload"; message = "naruto_fan uploaded a new video: Demon Slayer - Tanjiro's Journey"; link = "/video/3"; isRead = false; createdAt = baseTime - 1_800_000_000_000 });
    notifications.add({ id = 2; userId = 1; notifType = "reply"; message = "naruto_fan replied to your comment"; link = "/video/1"; isRead = false; createdAt = baseTime - 600_000_000_000 });
    nextNotifId := 3;
  };

  // Admin state
  let actionLog : List.List<AdminTypes.AdminAction> = List.empty();
  var nextActionId : Nat = 1;

  // Mixin inclusions
  include AuthMixin(users, usersById, sessions, nextUserId);
  include VideoMixin(videos, sessions, watchlists, viewRecords);
  include CreditMixin(credits, transactions, missions, sessions);
  include SocialMixin(comments, notifications, following, videoVotes, sessions, videos, usersById);
  include AdminMixin(users, videos, actionLog, sessions, credits, transactions);
  include ProfileMixin(users, videos, credits, following, sessions);
};
