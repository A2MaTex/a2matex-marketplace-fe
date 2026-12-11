import { FiActivity } from "react-icons/fi";
import NotAvailablePage from "../../../components/layout/NotAvailablePage";

const AuditLog = () => (
  <NotAvailablePage
    title="Audit log"
    description="Every admin and system action in one place."
    icon={<FiActivity />}
    reason="There is no central audit log API yet. Review decisions and entitlement changes keep their own history on their detail pages."
  />
);

export default AuditLog;
