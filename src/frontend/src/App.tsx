import { RouterProvider, createRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { apiGetMe, apiValidateSession } from "./api";
import { routeTree } from "./routeTree";
import { useAuthStore } from "./store";

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

function AppInner() {
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const hydrated = useRef(false);

  // On mount — hydrate auth state from stored token (run once)
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const storedToken = localStorage.getItem("anistream_token");
    if (!storedToken) return;
    (async () => {
      try {
        await apiValidateSession(storedToken);
        const me = await apiGetMe(storedToken);
        setUser(me);
      } catch {
        clearAuth();
      }
    })();
  }, [clearAuth, setUser]);

  return <RouterProvider router={router} />;
}

export default function App() {
  return <AppInner />;
}
