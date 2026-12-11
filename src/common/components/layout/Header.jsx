import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  FiBox,
  FiCreditCard,
  FiFlag,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiShield,
  FiShoppingBag,
  FiUser,
} from "react-icons/fi";
import { IoPersonCircleOutline } from "react-icons/io5";
import { Avatar } from "../common/Avatar";
import BrandLogo from "./BrandLogo";
import { HUB_LINKS, MAIN_NAV, isAdmin, isPublisher } from "./navigation";
import {
  Button,
  DropdownMenu,
  Drawer,
  IconButton,
  SearchInput,
  ThemeToggle,
} from "@/common/components/ui";
import { authApi } from "@/features/auth/api/authApi";
import { useAuthStore } from "@/features/auth/store/authStore";
import { formatBalance, spendableBalance } from "@/features/commerce/model/money";
import styles from "./Header.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

function useSignOut() {
  const navigate = useNavigate();
  return async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error(error);
      // Sign out locally even if the server call failed.
      useAuthStore.getState().logout();
    } finally {
      navigate("/");
    }
  };
}

function accountMenuItems(user, signOut) {
  const items = [
    { heading: user.fullName || user.email || "Your account" },
    { label: "Profile", to: "/profile", icon: <FiUser /> },
    { label: "My products", to: "/my-products", icon: <FiPackage /> },
    { label: "Orders", to: "/orders", icon: <FiShoppingBag /> },
    { label: "Wallet", to: "/wallet", icon: <FiCreditCard /> },
    { label: "Reports", to: "/reports", icon: <FiFlag /> },
  ];
  const hubs = [];
  if (isPublisher(user)) {
    hubs.push({ label: "Publisher Hub", to: HUB_LINKS.publisher, icon: <FiBox /> });
  }
  if (isAdmin(user)) {
    hubs.push({ label: "Admin Hub", to: HUB_LINKS.admin, icon: <FiShield /> });
  }
  if (hubs.length) items.push({ divider: true }, ...hubs);
  items.push(
    { divider: true },
    { label: "Sign out", icon: <FiLogOut />, onSelect: signOut, danger: true },
  );
  return items;
}

function HeaderSearch({ onSubmitted, className }) {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();
    const query = search.trim().slice(0, 100);
    navigate(query ? `/?q=${encodeURIComponent(query)}` : "/");
    onSubmitted?.();
  };

  return (
    <form role="search" onSubmit={submit} className={className}>
      <SearchInput
        label="Search marketplace products"
        placeholder="Search products…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        maxLength={100}
      />
    </form>
  );
}

function BalanceChip({ user }) {
  return (
    <Link to="/wallet" className={styles.balance} title="Balance · open your wallet">
      <span className={styles.balanceValue}>{formatBalance(spendableBalance(user))}</span>
      <span className={styles.balanceUnit}>VND</span>
    </Link>
  );
}

const Header = ({ user, avatar }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const signOut = useSignOut();
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.left}>
          <IconButton
            className={styles.menuButton}
            icon={<FiMenu />}
            label="Open menu"
            onClick={() => setMenuOpen(true)}
          />
          <BrandLogo />
          <nav className={styles.nav} aria-label="Main navigation">
            {MAIN_NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => cx(styles.navLink, isActive && styles.navActive)}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className={styles.right}>
          <HeaderSearch className={styles.search} />
          {user && <BalanceChip user={user} />}
          <ThemeToggle />
          {user ? (
            <DropdownMenu
              label="Account"
              items={accountMenuItems(user, signOut)}
              renderTrigger={(props) => (
                <button
                  type="button"
                  className={styles.accountButton}
                  aria-label="Account menu"
                  {...props}
                >
                  <span className={styles.avatar}>
                    {avatar ? <Avatar blob={avatar} /> : <IoPersonCircleOutline />}
                  </span>
                  <span className={styles.accountName}>
                    {user.fullName || "Account"}
                  </span>
                </button>
              )}
            />
          ) : (
            <div className={styles.authActions}>
              <Button to="/login" variant="ghost" size="sm">
                Sign in
              </Button>
              <Button to="/register" size="sm" className={styles.registerButton}>
                Create account
              </Button>
            </div>
          )}
        </div>
      </div>

      <Drawer open={menuOpen} onClose={closeMenu} title="Menu" width={320}>
        <div className={styles.mobileMenu}>
          <HeaderSearch onSubmitted={closeMenu} />
          <nav aria-label="Main navigation" className={styles.mobileNav}>
            {MAIN_NAV.map(({ to, label, end, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  cx(styles.mobileLink, isActive && styles.mobileLinkActive)
                }
              >
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          {user ? (
            <>
              <BalanceChip user={user} />
              <nav aria-label="Account" className={styles.mobileNav}>
                {accountMenuItems(user, signOut)
                  .filter((item) => item.label)
                  .map((item) =>
                    item.to ? (
                      <NavLink
                        key={item.label}
                        to={item.to}
                        onClick={closeMenu}
                        className={({ isActive }) =>
                          cx(styles.mobileLink, isActive && styles.mobileLinkActive)
                        }
                      >
                        {item.icon}
                        {item.label}
                      </NavLink>
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        className={cx(styles.mobileLink, item.danger && styles.danger)}
                        onClick={() => {
                          closeMenu();
                          item.onSelect();
                        }}
                      >
                        {item.icon}
                        {item.label}
                      </button>
                    ),
                  )}
              </nav>
            </>
          ) : (
            <div className={styles.mobileAuth}>
              <Button to="/login" variant="secondary" fullWidth onClick={closeMenu}>
                Sign in
              </Button>
              <Button to="/register" fullWidth onClick={closeMenu}>
                Create account
              </Button>
            </div>
          )}
        </div>
      </Drawer>
    </header>
  );
};

export default Header;
