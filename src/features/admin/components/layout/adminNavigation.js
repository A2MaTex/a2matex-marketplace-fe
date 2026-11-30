import {
  FiActivity,
  FiCreditCard,
  FiFileText,
  FiKey,
  FiLayers,
  FiMonitor,
  FiPackage,
  FiPieChart,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";

/** Admin Hub sidebar. Items without `to` have no API yet and show as "Soon". */
export const ADMIN_NAV_SECTIONS = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        icon: FiPieChart,
        status: "API needed",
        disabledReason: "Dashboard metrics require a future aggregate API.",
      },
    ],
  },
  {
    label: "Identity & Access",
    items: [
      {
        label: "User Management",
        icon: FiUsers,
        to: "/admin/users",
      },
      {
        label: "Publisher Moderation",
        icon: FiUserCheck,
        to: "/admin/publishers",
      },
      {
        label: "Roles & Permissions",
        icon: FiShield,
        to: "/admin/permission-role",
      },
    ],
  },
  {
    label: "Marketplace Governance",
    items: [
      {
        label: "Submission Review",
        icon: FiLayers,
        to: "/admin/submissions",
      },
      {
        label: "Product Releases",
        icon: FiPackage,
        to: "/admin/products",
      },
    ],
  },
  {
    label: "Commerce",
    items: [
      {
        label: "Entitlements",
        icon: FiKey,
        to: "/admin/entitlements",
      },
      {
        label: "Orders",
        icon: FiShoppingBag,
        disabledReason: "There is no Admin order API yet.",
      },
      {
        label: "Wallet Transactions",
        icon: FiCreditCard,
        to: "/admin/wallet-transactions",
      },
    ],
  },
  {
    label: "Distribution",
    items: [
      {
        label: "Launcher Releases",
        icon: FiMonitor,
        to: "/admin/launcher-releases",
      },
      {
        label: "Studio Releases",
        icon: FiPackage,
        to: "/admin/studio-releases",
      },
    ],
  },
  {
    label: "Content & Configuration",
    items: [
      {
        label: "Terms & Policy",
        icon: FiFileText,
        to: "/admin/terms",
      },
      {
        label: "System Settings",
        icon: FiSettings,
        to: "/admin/system-settings",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Audit Log",
        icon: FiActivity,
        disabledReason: "There is no central audit log API yet.",
      },
    ],
  },
];
