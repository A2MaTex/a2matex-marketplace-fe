import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { FiChevronsLeft, FiChevronsRight, FiMenu } from "react-icons/fi";
import { Drawer, IconButton } from "@/common/components/ui";
import styles from "./HubLayout.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");
const COLLAPSE_KEY = "a2m-hub-sidebar-collapsed";

const readCollapsed = () => {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * sections: [{ label, items: [{ label, to?, icon: Component, end?, disabledReason? }] }]
 * Items without `to` are shown disabled with `disabledReason` as the hint.
 */
function HubNav({ sections, collapsed = false, onNavigate }) {
  return (
    <nav className={styles.nav} aria-label="Hub navigation">
      {sections.map((section) => (
        <div className={styles.section} key={section.label}>
          <p className={cx(styles.sectionLabel, collapsed && "visually-hidden")}>
            {section.label}
          </p>
          <ul className={styles.items}>
            {section.items.map(({ label, to, icon: Icon, end, disabledReason }) => (
              <li key={label}>
                {to ? (
                  <NavLink
                    to={to}
                    end={end}
                    title={collapsed ? label : undefined}
                    onClick={onNavigate}
                    className={({ isActive }) => cx(styles.item, isActive && styles.active)}
                  >
                    <Icon aria-hidden="true" className={styles.icon} />
                    <span className={cx(styles.itemLabel, collapsed && "visually-hidden")}>
                      {label}
                    </span>
                  </NavLink>
                ) : (
                  <span
                    className={cx(styles.item, styles.disabled)}
                    aria-disabled="true"
                    title={disabledReason ?? `${label} is not available yet`}
                  >
                    <Icon aria-hidden="true" className={styles.icon} />
                    <span className={cx(styles.itemLabel, collapsed && "visually-hidden")}>
                      {label}
                      <span className={styles.soon}>Soon</span>
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Shared shell for Publisher Hub and Admin Hub: a sidebar under the global header.
 * @param {"scroll"|"fill"} contentMode "fill" gives pages a fixed-height area
 *   for their own panes (Publisher master–detail pages); "scroll" lets the page scroll.
 */
export default function HubLayout({ title, sections, contentMode = "scroll", children }) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, value ? "0" : "1");
      } catch {
        // ignore storage errors
      }
      return !value;
    });
  };

  return (
    <div className={cx(styles.shell, collapsed && styles.collapsed)}>
      <aside className={styles.sidebar} aria-label={`${title} sidebar`}>
        <div className={styles.sidebarHeader}>
          <p className={cx(styles.hubTitle, collapsed && "visually-hidden")}>{title}</p>
          <IconButton
            size="sm"
            icon={collapsed ? <FiChevronsRight /> : <FiChevronsLeft />}
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={toggleCollapsed}
            className={styles.collapseButton}
          />
        </div>
        <HubNav sections={sections} collapsed={collapsed} />
      </aside>

      <div className={styles.mobileBar}>
        <IconButton
          size="sm"
          variant="secondary"
          icon={<FiMenu />}
          label={`Open ${title} navigation`}
          onClick={() => setMobileOpen(true)}
        />
        <p className={styles.hubTitle}>{title}</p>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title={title} width={300}>
        <HubNav sections={sections} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <main className={cx(styles.content, styles[contentMode])}>
        {children ?? <Outlet />}
      </main>
    </div>
  );
}
