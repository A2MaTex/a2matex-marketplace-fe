import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { userApi } from "@api/user/userApi";
import { useAuthStore } from "../store/authStore";
import { CheckingAccessPage, ForbiddenPage } from "@/features/system/pages/StatusPage";

export default function RequireRole({ role, accessLabel = "Administrator" }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const location = useLocation();
  const [profileState, setProfileState] = useState(() =>
    user ? "ready" : "loading",
  );

  useEffect(() => {
    if (user || !isAuthenticated) return;

    let active = true;
    userApi
      .getMyProfile()
      .then(() => {
        if (active) setProfileState("ready");
      })
      .catch(() => {
        if (active) setProfileState("failed");
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, user]);

  if (!isAuthenticated || profileState === "failed") {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return (
      <Navigate
        to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    );
  }

  if (!user) return <CheckingAccessPage />;

  const allowed = user.roles?.some((item) => item?.name === role);
  if (!allowed) return <ForbiddenPage accessLabel={accessLabel} />;

  return <Outlet />;
}
