import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userApi } from "@api/user/userApi";
import { useAuthStore } from "@features/auth/store/authStore";
import Header from "@/common/components/layout/Header";
import HubLayout from "@/common/components/layout/HubLayout";
import { ADMIN_NAV_SECTIONS } from "./adminNavigation";

export default function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const avatarBlob = useAuthStore((s) => s.avatarBlob);
  const [loaded, setLoaded] = useState(!!user);

  const navigate = useNavigate();

  useEffect(() => {
    if (loaded) return;
    userApi
      .getMyProfile()
      .then(() => setLoaded(true))
      .catch(() => navigate("/"));
  }, [loaded, navigate]);

  return (
    <>
      <Header user={user} avatar={avatarBlob} />
      <HubLayout title="Admin Hub" sections={ADMIN_NAV_SECTIONS} contentMode="scroll" />
    </>
  );
}
