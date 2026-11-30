import { useState } from "react";
import {
  FiBox,
  FiDollarSign,
  FiEdit2,
  FiPlus,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Dialog,
  Drawer,
  DropdownMenu,
  EmptyState,
  ErrorState,
  FormField,
  IconButton,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  StatCard,
  StatusBadge,
  Stepper,
  Switch,
  TabPanel,
  Table,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
} from "@/common/components/ui";
import styles from "./DesignSystemPage.module.css";

const SWATCHES = [
  "bg",
  "surface",
  "surface-sunken",
  "border",
  "text",
  "text-muted",
  "primary",
  "primary-soft",
  "success",
  "warning",
  "danger",
  "info",
];

const STATUSES = [
  "DRAFT",
  "PENDING_SCAN",
  "READY_FOR_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "BUILD_FAILED",
  "EXPIRED",
];

const ROWS = [
  { id: "p-01", name: "Shipper Contact Setup", version: "1.2.0", status: "PUBLISHED", installs: 128 },
  { id: "p-02", name: "Daily Check-in Bot", version: "0.9.1", status: "READY_FOR_REVIEW", installs: 0 },
  { id: "p-03", name: "Inventory Sync", version: "2.0.0", status: "REJECTED", installs: 54 },
];

function Section({ title, children }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  const toast = useToast();
  const [tab, setTab] = useState("overview");
  const [page, setPage] = useState(3);
  const [sort, setSort] = useState({ key: "name", direction: "asc" });
  const [switchOn, setSwitchOn] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tableState, setTableState] = useState("data");

  const sortedRows = [...ROWS].sort((a, b) => {
    const order = String(a[sort.key]).localeCompare(String(b[sort.key]), undefined, {
      numeric: true,
    });
    return sort.direction === "asc" ? order : -order;
  });

  return (
    <div className={styles.page}>
      <PageHeader
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Design system" }]}
        title="Design system"
        description="Tokens and shared components for the A2MaTeX redesign. Use the theme toggle in the header to check both themes. Development builds only."
        actions={
          <>
            <Button variant="secondary" leftIcon={<FiEdit2 />}>
              Secondary
            </Button>
            <Button leftIcon={<FiPlus />}>Primary action</Button>
          </>
        }
      />

      <Section title="Color tokens">
        <div className={styles.swatches}>
          {SWATCHES.map((name) => (
            <div key={name} className={styles.swatch}>
              <span
                className={styles.swatchColor}
                style={{ background: `var(--color-${name})` }}
              />
              <code>--color-{name}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <Card>
          <p className={styles.typeDisplay}>IBM Plex Sans — Find the workflow.</p>
          <p className={styles.typeBody}>
            Body text is 15px with a 1.5 line height. Build and test visual workflows in
            Studio, publish them to Marketplace, then run them with Launcher.
          </p>
          <p className={styles.typeMono}>
            JetBrains Mono — v1.2.0 · sha256:9f2c…a41e · 31.000 ₫
          </p>
        </Card>
      </Section>

      <Section title="Buttons">
        <div className={styles.row}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" leftIcon={<FiTrash2 />}>
            Delete
          </Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Tooltip content="Edit product">
            <IconButton icon={<FiEdit2 />} label="Edit product" variant="secondary" />
          </Tooltip>
          <DropdownMenu
            label="Product actions"
            items={[
              { heading: "Product" },
              { label: "Edit listing", icon: <FiEdit2 />, onSelect: () => toast.info("Edit listing") },
              { label: "View releases", icon: <FiBox />, to: "/design-system" },
              { divider: true },
              { label: "Archive", icon: <FiTrash2 />, danger: true, onSelect: () => setConfirmOpen(true) },
            ]}
            renderTrigger={(props) => (
              <Button variant="secondary" {...props}>
                Actions
              </Button>
            )}
          />
        </div>
      </Section>

      <Section title="Form controls">
        <Card>
          <div className={styles.formGrid}>
            <FormField label="Product name" hint="Shown on the marketplace card." required>
              <Input placeholder="e.g. Shipper Contact Setup" />
            </FormField>
            <FormField label="Price" error="Enter a price of 0 or more.">
              <Input defaultValue="-5" inputMode="numeric" />
            </FormField>
            <FormField label="Category">
              <Select
                placeholder="Choose a category"
                defaultValue=""
                options={[
                  { value: "social", label: "Social media" },
                  { value: "ecommerce", label: "E-commerce" },
                  { value: "productivity", label: "Productivity" },
                ]}
              />
            </FormField>
            <FormField label="Search">
              <SearchInput placeholder="Search products…" />
            </FormField>
            <FormField label="Short description" className={styles.span2}>
              <Textarea placeholder="What does this workflow automate?" />
            </FormField>
            <Checkbox
              label="I accept the Publisher Terms"
              description="Required before the first submission."
            />
            <Switch label="Visible on marketplace" checked={switchOn} onChange={setSwitchOn} />
          </div>
        </Card>
      </Section>

      <Section title="Badges and status">
        <div className={styles.row}>
          <Badge>Neutral</Badge>
          <Badge tone="primary">Primary</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
          <Badge tone="info">Info</Badge>
        </div>
        <div className={styles.row}>
          {STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </Section>

      <Section title="Stat cards">
        <div className={styles.stats}>
          <StatCard label="Products" value="12" hint="3 waiting for review" icon={<FiBox />} />
          <StatCard label="Earnings" value="4.250" hint="Coin this month" icon={<FiDollarSign />} />
          <StatCard label="Customers" value="318" icon={<FiUsers />} />
          <StatCard label="Loading" loading />
        </div>
      </Section>

      <Section title="Stepper">
        <Card>
          <Stepper
            current="submission"
            steps={[
              { id: "project", label: "Project", description: "Workflow built in Studio" },
              { id: "product", label: "Product listing", description: "Name, media, pricing" },
              { id: "submission", label: "Submission", description: "Scan and admin review" },
              { id: "release", label: "Release", description: "Signed .a2m package" },
            ]}
          />
        </Card>
      </Section>

      <Section title="Tabs">
        <Card>
          <Tabs
            id="ds-tabs"
            label="Profile sections"
            value={tab}
            onChange={setTab}
            items={[
              { id: "overview", label: "Overview" },
              { id: "products", label: "My products", count: 4 },
              { id: "wallet", label: "Wallet" },
              { id: "disabled", label: "Disabled", disabled: true },
            ]}
          />
          <TabPanel tabsId="ds-tabs" id={tab}>
            <p className={styles.typeBody}>Content of the “{tab}” tab.</p>
          </TabPanel>
        </Card>
      </Section>

      <Section title="Table">
        <div className={styles.row}>
          {["data", "loading", "empty", "error"].map((state) => (
            <Button
              key={state}
              size="sm"
              variant={tableState === state ? "primary" : "secondary"}
              onClick={() => setTableState(state)}
            >
              {state}
            </Button>
          ))}
        </div>
        <Table
          caption="Products"
          rows={tableState === "empty" ? [] : sortedRows}
          loading={tableState === "loading"}
          error={tableState === "error" ? "Products could not be loaded." : undefined}
          onRetry={() => setTableState("data")}
          empty={
            <EmptyState
              compact
              title="No products yet"
              description="Create a product to list your workflow on the marketplace."
              action={<Button leftIcon={<FiPlus />}>Create product</Button>}
            />
          }
          sort={sort}
          onSortChange={setSort}
          onRowClick={(row) => toast.info(row.name, "Row opened")}
          columns={[
            { key: "name", header: "Product", sortable: true },
            { key: "version", header: "Version", mono: true },
            { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
            { key: "installs", header: "Installs", align: "right", sortable: true },
          ]}
        />
        <Pagination page={page} pageCount={12} total={132} pageSize={12} onChange={setPage} />
      </Section>

      <Section title="Feedback">
        <div className={styles.stack}>
          <Alert tone="info" title="Lease renewal">
            Execution leases renew automatically while Launcher is online.
          </Alert>
          <Alert tone="success" title="Submission approved" />
          <Alert
            tone="warning"
            title="Changes requested"
            action={<Button size="sm" variant="secondary">View notes</Button>}
          >
            The reviewer asked for a clearer product description.
          </Alert>
          <Alert tone="danger" title="Build failed">
            The release package could not be signed.
          </Alert>
          <div className={styles.row}>
            <Button variant="secondary" onClick={() => toast.success("Saved", "Your product was updated.")}>
              Success toast
            </Button>
            <Button variant="secondary" onClick={() => toast.error("Upload failed", "The file is larger than 10 MB.")}>
              Error toast
            </Button>
          </div>
          <div className={styles.twoCol}>
            <Card>
              <EmptyState
                title="Nothing here yet"
                description="Products you buy appear here."
                action={<Button to="/">Browse marketplace</Button>}
              />
            </Card>
            <Card>
              <ErrorState onRetry={() => toast.info("Retrying…")} />
            </Card>
          </div>
          <Card>
            <div className={styles.stack}>
              <Skeleton width="40%" height={20} />
              <Skeleton />
              <Skeleton width="80%" />
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Overlays">
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
            Open confirm
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open drawer
          </Button>
        </div>
      </Section>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Edit listing"
        description="Changes are saved as a draft until you submit."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDialogOpen(false)}>Save draft</Button>
          </>
        }
      >
        <FormField label="Product name" required>
          <Input defaultValue="Shipper Contact Setup" />
        </FormField>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.success("Product archived");
        }}
        tone="danger"
        title="Archive this product?"
        description="Customers who own it keep access, but it is hidden from the marketplace."
        confirmLabel="Archive"
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Order #A2M-1042"
        description="Paid with Coin on 28/11/2026"
        footer={<Button onClick={() => setDrawerOpen(false)}>Done</Button>}
      >
        <div className={styles.stack}>
          <StatusBadge status="COMPLETED" />
          <p className={styles.typeBody}>Shipper Contact Setup · 30 days · 2 devices</p>
        </div>
      </Drawer>
    </div>
  );
}
