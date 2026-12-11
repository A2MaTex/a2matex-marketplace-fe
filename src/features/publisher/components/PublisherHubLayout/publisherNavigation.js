import {
  FiBox,
  FiDollarSign,
  FiFlag,
  FiGitBranch,
  FiGrid,
  FiLayers,
  FiPackage,
} from "react-icons/fi";

/** Publisher Hub sidebar, in the order of the publishing flow. */
export const PUBLISHER_NAV_SECTIONS = [
  {
    label: "Home",
    items: [{ label: "Overview", to: "/publisher/overview", icon: FiGrid }],
  },
  {
    label: "Publishing flow",
    items: [
      { label: "Projects & Drafts", to: "/publisher/projects", icon: FiGitBranch },
      { label: "Products & Offers", to: "/publisher/products", icon: FiBox },
      { label: "Submissions & Scans", to: "/publisher/submissions", icon: FiLayers },
      { label: "Releases", to: "/publisher/releases", icon: FiPackage },
      { label: "Reports", to: "/publisher/reports", icon: FiFlag },
    ],
  },
  {
    label: "Money",
    items: [{ label: "Earnings & payouts", to: "/publisher/earnings", icon: FiDollarSign }],
  },
];
