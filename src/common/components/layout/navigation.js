import { FiGrid, FiLayers, FiMonitor } from "react-icons/fi";
import ROLE from "@/constants/roles";

export const MAIN_NAV = [
  { label: "Marketplace", to: "/", end: true, icon: FiGrid },
  { label: "Desktop Launcher", to: "/launcher", icon: FiMonitor },
  { label: "Studio", to: "/studio", icon: FiLayers },
];

export const HUB_LINKS = {
  publisher: "/publisher/overview",
  admin: "/admin/submissions",
};

const hasRole = (user, roleName) =>
  Boolean(user?.roles?.some((role) => role.name === roleName));

export const isAdmin = (user) => hasRole(user, ROLE.ADMIN);
export const isPublisher = (user) => hasRole(user, ROLE.PUBLISHER);
