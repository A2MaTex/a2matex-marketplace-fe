import { FiAlertTriangle } from "react-icons/fi";
import NotAvailablePage from "../../../components/layout/NotAvailablePage";

const Violation = () => (
  <NotAvailablePage
    title="Violations"
    description="Reports about products that break the marketplace rules."
    icon={<FiAlertTriangle />}
    reason="There is no violation report API yet. Suspend a product from Product Releases in the meantime."
  />
);

export default Violation;
