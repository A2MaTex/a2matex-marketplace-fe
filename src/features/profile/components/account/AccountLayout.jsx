import { useState } from "react";
import { NavLink } from "react-router-dom";
import { FiCreditCard, FiPackage, FiPlusCircle, FiShoppingBag, FiUser } from "react-icons/fi";
import { Avatar } from "@/common/components/common/Avatar";
import { Badge, Button } from "@/common/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { formatBalance } from "@/features/commerce/model/money";
import TopUpModal from "../top-up/TopUpModal";
import styles from "./AccountLayout.module.css";

const TABS = [
  { to: "/profile", label: "Profile", icon: FiUser },
  { to: "/my-products", label: "My products", icon: FiPackage },
  { to: "/orders", label: "Orders", icon: FiShoppingBag },
  { to: "/wallet", label: "Wallet", icon: FiCreditCard },
];

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "A";

/**
 * Shared frame for the signed-in account pages: identity + balance header and
 * tab links (Profile, My products, Orders, Wallet).
 * `avatarOverride` lets the profile page show an unsaved avatar preview.
 */
export default function AccountLayout({ children, avatarOverride, onBalanceChanged }) {
  const user = useAuthStore((s) => s.user);
  const avatarBlob = useAuthStore((s) => s.avatarBlob);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const balance = user?.balance ?? "0";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.identity}>
            <span className={styles.avatar}>
              {avatarOverride ? (
                <img src={avatarOverride} alt="" />
              ) : avatarBlob ? (
                <Avatar blob={avatarBlob} />
              ) : (
                <span aria-hidden="true">{initials(user?.fullName)}</span>
              )}
            </span>
            <div className={styles.identityText}>
              <h1 className={styles.name}>{user?.fullName || "Your account"}</h1>
              <div className={styles.roles}>
                {(user?.roles ?? []).map((role) => (
                  <Badge key={role.name} tone={role.name === "ADMIN" ? "warning" : "primary"}>
                    {role.name.charAt(0) + role.name.slice(1).toLowerCase()}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.balance}>
            <div>
              <p className={styles.balanceLabel}>Balance</p>
              <p className={styles.balanceValue}>
                {formatBalance(balance)} <span>VND</span>
              </p>
            </div>
            <Button size="sm" leftIcon={<FiPlusCircle />} onClick={() => setTopUpOpen(true)}>
              Top up
            </Button>
          </div>
        </header>

        <nav className={styles.tabs} aria-label="Account sections">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabActive : ""}`}
            >
              <Icon aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.content}>{children}</div>
      </div>

      {topUpOpen && (
        <TopUpModal
          balance={balance}
          onClose={() => setTopUpOpen(false)}
          onBalanceChanged={(newBalance) => {
            const store = useAuthStore.getState();
            store.setUser({ ...store.user, balance: newBalance });
            setTopUpOpen(false);
            onBalanceChanged?.(newBalance);
          }}
        />
      )}
    </div>
  );
}
