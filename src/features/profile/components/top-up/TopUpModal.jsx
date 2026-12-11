import { useState, useEffect, useRef, useCallback } from "react";
import styles from "./TopUpModal.module.css";
import { Button, FormField, Input } from "@/common/components/ui";
import { topUpApi } from "../../api/topUpApi";
import axiosInstance from "@lib/axios";
import { getMeUrl } from "@/common/api/user/userUrl";
import { MdOutlineAccountBalanceWallet } from "react-icons/md";
import { FiCopy, FiX } from "react-icons/fi";
import { userApi } from "@/common/api/user/userApi";
import {
  formatBalance,
  normalizeDecimalString,
} from "@/features/commerce/model/money";
import { createVietQrImageUrl } from "@/features/commerce/model/vietQr";

const MAX_SAFE_AMOUNT = BigInt(Number.MAX_SAFE_INTEGER);

const TopUpModal = ({
  balance,
  onClose,
  onBalanceChanged,
  // `balance` là MỐC SO SÁNH (ví mua hàng — thứ nạp tiền làm đổi), còn con số HIỂN THỊ phải
  // là tổng hai ví, cùng thước đo với "Available balance" ở dialog mua hàng. Một prop không
  // kham được hai việc: trước đây chúng trùng nhau nên không lộ, sau khi tách ví thì người
  // có 500k ví bán và 0 ví mua sẽ thấy dialog nói 500.000 còn modal nạp tiền nói 0.
  displayBalance,
  onTopUpSuccess,
}) => {
  const [amount, setAmount] = useState("");
  const [topUpData, setTopUpData] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState(null);

  const pollIntervalRef = useRef(null);

  /* Build VietQR URL from topUpData */
  const vietqrUrl = topUpData
    ? createVietQrImageUrl({
        accountNumber: topUpData.bankAccountNumber,
        bankName: topUpData.bankName,
        accountHolder: topUpData.accountHolderName,
        amount: topUpData.amount,
        transferContent: topUpData.transferContent,
      })
    : "";

  const startPolling = (initialBalance) => {
    setPolling(true);
    pollIntervalRef.current = setInterval(async () => {
      try {
        const res = await axiosInstance.get(getMeUrl);
        const profile = res.data.data;
        // So sánh trên VÍ MUA HÀNG: nạp tiền chỉ làm đổi ví này. So trên tổng sẽ bị tiền
        // bán hàng về làm nhiễu, và báo "đã nạp xong" khi chưa có đồng nào vào.
        const newBalance = normalizeDecimalString(profile.balance);
        if (newBalance !== normalizeDecimalString(initialBalance)) {
          clearInterval(pollIntervalRef.current);
          setPolling(false);
          try {
            // forceRefresh: KHÔNG có nó thì lời gọi này có thể ăn lại một request đang bay
            // được bắt đầu TRƯỚC khi tiền về, và store giữ nguyên số cũ trong khi modal đã
            // báo "nạp xong".
            await userApi.getMyProfile({ forceRefresh: true });
          } catch (profileError) {
            console.error("Balance refresh error:", profileError);
          }
          // Báo lên VÍ MUA HÀNG, đúng thứ vừa đổi. KHÔNG báo tổng hai ví: ProfilePage ghi
          // thẳng con số này vào `profile.balance`, nên đưa tổng vào là thẻ số dư cộng
          // phần ví bán hàng LẦN THỨ HAI và hiện số cao hơn thực tế.
          (onBalanceChanged ?? onTopUpSuccess)?.(newBalance);
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 10000);
  };

  const handleSubmit = async () => {
    if (!/^\d+$/.test(amount) || BigInt(amount) <= 0n) {
      setError("Please enter a valid amount greater than 0.");
      return;
    }
    const exactAmount = BigInt(amount);
    if (exactAmount > MAX_SAFE_AMOUNT) {
      setError("This amount is too large to submit safely.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const data = await topUpApi.createTopUp(Number(exactAmount));
      setTopUpData(data);
      startPolling(balance);
    } catch (err) {
      const raw = err?.response?.data?.message;
      let msg;
      if (Array.isArray(raw)) {
        msg = raw
          .map((item) => (typeof item === "object" ? item.message : item))
          .join(", ");
      } else {
        msg = raw || "Failed to create top-up request. Please try again.";
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = useCallback(() => {
    clearInterval(pollIntervalRef.current);
    onClose();
  }, [onClose]);

  /* Cleanup on unmount */
  useEffect(() => {
    return () => clearInterval(pollIntervalRef.current);
  }, []);

  /* Escape key handler */
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleClose]);

  return (
    <div
      className={styles.overlay}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Top Up"
      >
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContain}>
            <span className={styles.balancePill}>
              Balance: {formatBalance(displayBalance ?? balance)} VND
            </span>
            <h2 className={styles.title}>Top up your balance</h2>
          </div>
          <button
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Close"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className={styles.body}>
          {error && <div className={styles.errorBox}>{error}</div>}

          {!topUpData && (
            <div className={styles.amountRow}>
              <FormField label="Amount" hint="Whole number in VND.">
                <Input
                  type="number"
                  inputMode="numeric"
                  leftIcon={<MdOutlineAccountBalanceWallet />}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={!!topUpData}
                  placeholder="e.g. 100000"
                  min="1"
                  step="1"
                />
              </FormField>
              <span className={styles.vndSuffix}>VND</span>
            </div>
          )}

          {/* QR section — shown after POST succeeds */}
          {topUpData && (
            <div className={styles.qrSection}>
              <p className={styles.qrLabel}>Scan the QR code with your banking app</p>
              <div className={styles.qrLayout}>
                <div className={styles.qrImageWrap}>
                  <img
                    src={vietqrUrl}
                    alt="VietQR payment code"
                    className={styles.qrImage}
                  />
                </div>
                <div className={styles.paymentInfo}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Reference Code</span>
                    <span className={styles.infoValue}>
                      {topUpData.referenceCode}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Amount</span>
                    <span className={styles.infoValue}>
                      {formatBalance(topUpData.amount)} VND
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>
                      Bank Account Number
                    </span>
                    <span className={styles.infoValue}>
                      {topUpData.bankAccountNumber}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Bank Name</span>
                    <span className={styles.infoValue}>
                      {topUpData.bankName}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>
                      Account Holder Name
                    </span>
                    <span className={styles.infoValue}>
                      {topUpData.accountHolderName}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Transfer Content</span>
                    <span className={styles.infoValueCopy}>
                      {topUpData.transferContent}
                      <button
                        className={styles.copyBtn}
                        onClick={() =>
                          navigator.clipboard.writeText(
                            topUpData.transferContent,
                          )
                        }
                        aria-label="Copy transfer content"
                        title="Copy"
                      >
                        <FiCopy size={13} />
                      </button>
                    </span>
                  </div>
                </div>
              </div>
              {polling && (
                <p className={styles.pollingNote}>
                  ⟳ Waiting for payment confirmation…
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <Button
            variant="ghost"
            onClick={handleClose}
          >
            Cancel
          </Button>
          {!topUpData && (
            <Button
              variant="primary"
              className={styles.submitButton}
              onClick={handleSubmit}
              loading={submitting}
              disabled={submitting || !!topUpData}
              leftIcon={<MdOutlineAccountBalanceWallet />}
            >
              Create payment QR
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TopUpModal;
