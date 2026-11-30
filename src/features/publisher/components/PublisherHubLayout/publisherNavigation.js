import {
  FiActivity,
  FiBox,
  FiCreditCard,
  FiGitBranch,
  FiLayers,
  FiPackage,
} from "react-icons/fi";

/** Publisher Hub sidebar, in the order of the publishing flow. */
export const PUBLISHER_NAV_SECTIONS = [
  {
    label: "Tool pipeline",
    items: [
      { label: "Projects & Drafts", to: "/publisher/projects", icon: FiGitBranch },
      { label: "Products & Offers", to: "/publisher/products", icon: FiBox },
      { label: "Submissions & Scans", to: "/publisher/submissions", icon: FiLayers },
    ],
  },
  {
    label: "Deployment & ops",
    items: [{ label: "Release Versions", to: "/publisher/releases", icon: FiPackage }],
  },
  {
    label: "Earnings & insights",
    items: [
      { label: "Payment Config", to: "/publisher/payment", icon: FiCreditCard },
      { label: "Summary & Statistics", to: "/publisher/statistics", icon: FiActivity },
    ],
  },
];
