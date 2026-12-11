import { Alert, Button, Dialog } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

export default function ScanRetryDialog({ submission, busy, error, onConfirm, onClose }) {
  const republish = submission.scanStatus === "QUEUED";
  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      size="sm"
      title={republish ? "Send the queued scan again?" : "Run the scan again?"}
      description={
        republish
          ? "The scan is stuck in the queue. This sends the same attempt to the scanner again."
          : "This starts a new scan attempt on the same submitted workflow."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={onConfirm} loading={busy} data-autofocus>
            {republish ? "Send again" : "Start new scan"}
          </Button>
        </>
      }
    >
      <div className={frame.stackLg}>
        <dl className={frame.facts}>
          <div>
            <dt>Submission</dt>
            <dd>#{submission.number}</dd>
          </div>
          <div>
            <dt>Current attempt</dt>
            <dd>{submission.scanAttempt}</dd>
          </div>
          <div>
            <dt>Next attempt</dt>
            <dd>{republish ? submission.scanAttempt : submission.scanAttempt + 1}</dd>
          </div>
        </dl>
        {error ? <Alert tone="danger">{error.message}</Alert> : null}
      </div>
    </Dialog>
  );
}
