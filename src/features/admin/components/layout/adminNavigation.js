import {
  FiActivity,
  FiAlertTriangle,
  FiArrowUpRight,
  FiBarChart2,
  FiCreditCard,
  FiFileText,
  FiFlag,
  FiKey,
  FiLayers,
  FiMonitor,
  FiPackage,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";

/**
 * Admin Hub sidebar, grouped by the job at hand. Items without `to` have no
 * API yet and show as disabled with the reason.
 */
export const ADMIN_NAV_SECTIONS = [
  {
    label: "Overview",
    items: [{ label: "Revenue & Products", icon: FiBarChart2, to: "/admin/analytics" }],
  },
  {
    label: "Moderation",
    items: [
      { label: "Submission Review", icon: FiLayers, to: "/admin/submissions" },
      { label: "Product Releases", icon: FiPackage, to: "/admin/products" },
      { label: "Reports", icon: FiFlag, to: "/admin/reports" },
      { label: "Publisher Moderation", icon: FiUserCheck, to: "/admin/publishers" },
      {
        label: "Violations",
        icon: FiAlertTriangle,
        disabledReason: "There is no violation report API yet.",
      },
    ],
  },
  {
    label: "Users & Access",
    items: [
      { label: "Users", icon: FiUsers, to: "/admin/users" },
      { label: "Roles & Permissions", icon: FiShield, to: "/admin/permission-role" },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Withdrawals", icon: FiArrowUpRight, to: "/admin/withdrawals" },
      { label: "Wallet Transactions", icon: FiCreditCard, to: "/admin/wallet-transactions" },
      { label: "Entitlements", icon: FiKey, to: "/admin/entitlements" },
      {
        label: "Orders",
        icon: FiShoppingBag,
        disabledReason: "There is no Admin order API yet.",
      },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Launcher Releases", icon: FiMonitor, to: "/admin/launcher-releases" },
      { label: "Studio Releases", icon: FiPackage, to: "/admin/studio-releases" },
      { label: "Terms & Policy", icon: FiFileText, to: "/admin/terms" },
      { label: "System Settings", icon: FiSettings, to: "/admin/system-settings" },
      {
        label: "Audit Log",
        icon: FiActivity,
        disabledReason: "There is no central audit log API yet.",
      },
    ],
  },
];
