import { EmptyState, PageHeader } from "@/common/components/ui";
import frame from "./AdminPage.module.css";

/** Admin Hub section that has no backend API yet. */
export default function NotAvailablePage({ title, description, icon, reason }) {
  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader title={title} description={description} />
        <EmptyState icon={icon} title="Not available yet" description={reason} />
      </div>
    </div>
  );
}
