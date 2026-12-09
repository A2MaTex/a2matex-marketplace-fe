import { Dialog } from "@/common/components/ui";

/** Product / release action dialog; can't be dismissed while a request runs. */
export default function GovernanceDialog({ title, description, busy, onClose, footer, children }) {
  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title={title}
      description={description}
      footer={footer}
    >
      {children}
    </Dialog>
  );
}
