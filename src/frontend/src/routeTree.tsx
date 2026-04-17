import {
  Outlet,
  createRootRoute,
  createRoute,
  redirect,
} from "@tanstack/react-router";
import Layout from "./Layout";
import Admin from "./pages/Admin";
import Creator from "./pages/Creator";
import CreatorUpload from "./pages/CreatorUpload";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import VideoDetail from "./pages/VideoDetail";

// ── Root ─────────────────────────────────────────────────────────────────────

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

// ── Routes ────────────────────────────────────────────────────────────────────

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: Login,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: Register,
});

const videoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/video/$id",
  component: VideoDetail,
});

const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/search",
  component: Search,
});

const creatorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/creator",
  component: Creator,
});

const creatorUploadRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/creator/upload",
  component: CreatorUpload,
});

const profileSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/settings",
  beforeLoad: () => {
    const token = localStorage.getItem("anistream_token");
    if (!token) throw redirect({ to: "/login" });
  },
  component: Settings,
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/$username",
  component: Profile,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  beforeLoad: () => {
    const token = localStorage.getItem("anistream_token");
    if (!token) throw redirect({ to: "/login" });
  },
  component: Admin,
});

// ── Route tree export ──────────────────────────────────────────────────────────

export const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  registerRoute,
  videoRoute,
  searchRoute,
  creatorRoute,
  creatorUploadRoute,
  profileSettingsRoute,
  profileRoute,
  adminRoute,
]);
