import { useEffect, useState } from "react";
import Input from "@components/common/Input";
import Button from "@components/common/Button";
import { profileApi } from "../api/profileApi";
import AvatarUpload from "../components/AvatarUpload";
import ActivatePublisherModal from "../components/ActivatePublisherModal";
import TopUpModal from "../components/top-up/TopUpModal";
import styles from "./ProfilePage.module.css";

import {
  BsPersonBadge,
  BsShieldLock,
  BsCheckCircleFill,
  BsGlobe2,
  BsGithub,
  BsTwitterX,
  BsLinkedin,
  BsInstagram,
  BsTrash3,
  BsRocketTakeoff,
} from "react-icons/bs";
import {
  FiPhone,
  FiCalendar,
  FiMapPin,
  FiUser,
  FiMail,
  FiAlignLeft,
  FiRefreshCw,
  FiSave,
  FiLock,
  FiLogOut,
  FiUpload,
} from "react-icons/fi";
import { MdOutlineAccountBalanceWallet } from "react-icons/md";
import { userApi } from "@/common/api/user/userApi";
import { staticApi } from "@/common/api/static/staticApi";
import { Avatar } from "../../../common/components/common/Avatar";
import { cacheImage } from "@/lib/cache";
import { useAuthStore } from "@/features/auth/store/authStore";
import ROLE from "@/constants/roles";
import GENDER from "@/constants/gender";
import { authApi } from "@/features/auth/api/authApi";
import { getApiErrorMessage, getErrorMessage } from "@lib/errorMessageHandler";
import { useNavigate } from "react-router-dom";
import { formatBalance, spendableBalance } from "@/features/commerce/model/money";
// DEF-035

const SOCIAL_FIELDS = [
  {
    key: "website",
    label: "PERSONAL WEBSITE / PORTFOLIO",
    icon: <BsGlobe2 size={13} />,
  },
  {
    key: "github",
    label: "GITHUB DEVELOPER REPO",
    icon: <BsGithub size={13} />,
  },
  { key: "twitter", label: "TWITTER / X FEED", icon: <BsTwitterX size={13} /> },
  {
    key: "linkedin",
    label: "LINKEDIN NETWORK",
    icon: <BsLinkedin size={13} />,
  },
  { key: "instagram", label: "INSTAGRAM", icon: <BsInstagram size={13} /> },
];

const EMPTY_PROFILE = {
  fullName: "",
  email: "",
  phone: "",
  birthday: "",
  gender: "",
  address: "",
  bio: "",
  website: "",
  github: "",
  twitter: "",
  linkedin: "",
  instagram: "",
  avatarStaticId: null,
  balance: 0,
  earningBalance: 0,
  createdAt: null,
  roles: [],
};

const EMPTY_PW = {
  currentPassword: "",
  newPassword: "",
  confirmNewPassword: "",
};

/* ── component ───────────────────────────────────────────────── */
const ProfilePage = () => {
  const initProfile = { ...EMPTY_PROFILE, ...useAuthStore((s) => s.user) };

  const [profile, setProfile] = useState(initProfile);
  const [avatar, setAvatar] = useState(useAuthStore((s) => s.avatarBlob));
  const [form, setForm] = useState(initProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { msg, type }
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showPublisherModal, setShowPublisherModal] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null); // local data-URL before save

  const [pwForm, setPwForm] = useState(EMPTY_PW);
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const navigate = useNavigate();

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  /* field change */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleGender = (val) => setForm((f) => ({ ...f, gender: val }));

  /* discard */
  const handleDiscard = () => {
    setForm({ ...profile });
    setAvatarPreview(null);
  };

  /* save profile */
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName || null,
        avatarStaticId: form.avatarStaticId || null,
        bio: form.bio || null,
        website: form.website || null,
        twitter: form.twitter || null,
        linkedin: form.linkedin || null,
        github: form.github || null,
        instagram: form.instagram || null,
        gender: form.gender || null,
        birthday: form.birthday ? new Date(form.birthday) : null,
        address: form.address || null,
        phone: form.phone || null,
        email: form.email || null,
      };
      await profileApi.updateMyProfile(payload);
      // Số dư KHÔNG đi theo form: nó không sửa được ở màn này, mà `form` có thể còn là
      // EMPTY_PROFILE nếu lần tải hồ sơ đầu tiên hỏng (chỗ đó chỉ hiện toast). Để nó đi
      // theo thì một lần Lưu sẽ ghi 0 đè lên số dư thật, và Header tụt về 0 theo.
      const committedProfile = {
        ...form,
        balance: profile.balance,
        earningBalance: profile.earningBalance,
      };
      let committedAvatar = avatar;

      if (payload.avatarStaticId) {
        try {
          const ava = await staticApi.getImageById({
            imageId: payload.avatarStaticId,
          });
          committedAvatar = ava.data;
          await cacheImage(profile.id, ava.data);
        } catch (error) {
          // The profile is already saved. Avoid keeping the previous image under
          // a newly committed avatar ID if the image refresh fails.
          if (payload.avatarStaticId !== profile.avatarStaticId) {
            committedAvatar = null;
          }
          console.error("Unable to refresh the saved avatar.", error);
        }
      } else {
        committedAvatar = null;
      }

      setProfile(committedProfile);
      setForm(committedProfile);
      setAvatar(committedAvatar);
      setAvatarPreview(null); // preview now committed — clear so server URL takes over

      const authStore = useAuthStore.getState();
      authStore.setUser({
        ...authStore.user,
        ...committedProfile,
      });
      authStore.setAvatarBlob(committedAvatar);

      showToast("Saved successfully." /* MSG13 */);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Could not save the profile. Please try again."), "error");
    } finally {
      setSaving(false);
    }
  };

  /* avatar upload done */
  const handleAvatarDone = (staticId, previewUrl) => {
    setForm((f) => ({ ...f, avatarStaticId: staticId }));
    setAvatarPreview(previewUrl);
    setShowAvatarModal(false);
    showToast("Your image is ready. Click Save to apply it.");
  };

  /* delete avatar */
  const handleDeleteAvatar = () => {
    setForm((f) => ({ ...f, avatarStaticId: null }));
    setAvatarPreview(null);
  };

  /* bio char count */
  const bioLen = (form.bio || "").length;

  /* join date */
  const joinedDate = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  /* change password */
  const handlePwChange = (e) => {
    const { name, value } = e.target;
    setPwForm((f) => ({ ...f, [name]: value }));
    setPwErrors((e) => ({ ...e, [name]: "" }));
  };

  const validatePw = () => {
    const errs = {};
    if (!pwForm.currentPassword)
      errs.currentPassword = "Please enter your current password.";
    if (!pwForm.newPassword || pwForm.newPassword.length < 6 || pwForm.newPassword.length > 100)
      errs.newPassword = "New password must be 6–100 characters long."; // DEF-031
    if (pwForm.newPassword !== pwForm.confirmNewPassword)
      errs.confirmNewPassword = "New password and confirm new password must match.";
    return errs;
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    const errs = validatePw();
    if (Object.keys(errs).length) {
      setPwErrors(errs);
      return;
    }
    setPwSaving(true);
    try {
      await profileApi.changePassword(pwForm);
      setPwForm(EMPTY_PW);
      showToast("Password changed successfully.");
    } catch (err) {
      // DEF-013
      const error = getErrorMessage({ message: err?.response?.data?.message });
      if (error?.isFormError) {
        const fieldErrors = { ...error.data };
        if (
          Array.isArray(err?.response?.data?.message) &&
          err.response.data.message.some((m) => m?.message === "Error.InvalidPassword")
        ) {
          delete fieldErrors.password;
          fieldErrors.currentPassword = "Current password is incorrect."; // MSG14
        }
        setPwErrors(fieldErrors);
      } else {
        showToast(error?.data || "Could not change the password. Please try again.", "error");
      }
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = () => {
    try {
      authApi.logout();
    } catch (error) {
      console.error(error);
    } finally {
      navigate("/");
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const { user: myProfile, imgBlob } = await userApi.getMyProfile();
        const merged = { ...EMPTY_PROFILE, ...myProfile };
        setProfile(merged);
        setForm(merged);
        setAvatar(imgBlob ?? null);
      } catch {
        showToast("Unable to load account information.", "error");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  },[])

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <FiRefreshCw className={styles.spinIcon} size={28} />
        <span>Loading profile…</span>
      </div>
    );
  }

  return (
    <>
      <div className={styles.page}>
        {/* ── Toast ── */}
        {toast && (
          <div className={`${styles.toast} ${styles[`toast_${toast.type}`]}`}>
            {toast.type === "success" ? (
              <BsCheckCircleFill size={14} />
            ) : (
              <FiLock size={14} />
            )}
            {toast.msg}
          </div>
        )}

        <div className={styles.inner}>
          {/* ══ Top banner ══════════════════════════════════════ */}
          <div className={styles.banner}>
            {/* Avatar */}
            <div className={styles.avatarWrap}>
              <div className={styles.avatar}>
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="avatar"
                    className={styles.avatarImg}
                  />
                ) : form.avatarStaticId ? (
                  <Avatar blob={avatar} />
                ) : (
                  <FiUser size={36} color="#4b5268" />
                )}
              </div>
              <span className={styles.avatarOnline} />
            </div>

            {/* Info */}
            <div className={styles.bannerInfo}>
              <div className={styles.bannerNameRow}>
                <h1 className={styles.bannerName}>{profile.fullName || "—"}</h1>
                {profile.roles.map((e) => (
                  <span className={styles.roleBadge}>{e.name}</span>
                ))}
              </div>
              <p className={styles.bannerBio}>{profile.bio || "No bio set."}</p>
              <div className={styles.bannerMeta}>
                <span>
                  <FiCalendar size={12} /> Member since {joinedDate}
                </span>
                <button
                  className={styles.metaBtn}
                  onClick={() => setShowAvatarModal(true)}
                >
                  <FiUpload size={12} /> Upload New Avatar
                </button>
                <button
                  className={styles.metaBtnDanger}
                  onClick={handleDeleteAvatar}
                  disabled={!form.avatarStaticId && !avatarPreview}
                >
                  <BsTrash3 size={12} /> Delete
                </button>
              </div>
            </div>

            {/* Balance */}
            <div className={styles.balanceCard}>
              <div className={styles.balanceLabel}>
                ACCOUNT BALANCE
                <MdOutlineAccountBalanceWallet color="#59e4f2" size={18} />
              </div>
              {/* Con số lớn là TỔNG tiêu được. Hai dòng dưới tách rõ phần nào rút ra
                  được: ví mua hàng là tiền nạp vào, không rút ra tiền mặt được. */}
              <div className={styles.balanceAmount}>
                {formatBalance(spendableBalance(profile))}
                <span className={styles.balanceCurrency}>VND</span>
              </div>
              <p className={styles.walletBreakdown}>
                <span>
                  Top-ups
                  <em>not withdrawable</em>
                </span>
                <strong>{formatBalance(profile.balance ?? 0)}</strong>
              </p>
              <p className={styles.walletBreakdown}>
                <span>
                  Sales earnings
                  <em>withdrawable</em>
                </span>
                <strong>{formatBalance(profile.earningBalance ?? 0)}</strong>
              </p>
              <button
                className={styles.topUpBtn}
                onClick={() => setShowTopUpModal(true)}
              >
                ⊕ Top Up / Add Funds
              </button>
            </div>
          </div>

          {/* ══ Publisher CTA ════════════════════════════════════ */}
          {!profile.roles.some((e) => e.name === ROLE.PUBLISHER) && (
            <div className={styles.publisherBanner}>
              <div className={styles.publisherIcon}>
                <BsRocketTakeoff size={20} />
              </div>
              <div className={styles.publisherText}>
                <h3>Become an A2MaTeX Verified Publisher</h3>
                <p>
                  Publish proprietary automation tools (.exe), obfuscate
                  binaries with hardware-bound DRM Enclave, and earn an 85%
                  creator payout revenue share with real-time telemetry.
                </p>
              </div>
              <Button
                leftIcon={<BsRocketTakeoff size={14} />}
                className={styles.publisherBtn}
                onClick={() => setShowPublisherModal(true)}
              >
                Activate Publisher Role
              </Button>
            </div>
          )}

          {/* ══ Main grid ════════════════════════════════════════ */}
          <div className={styles.mainGrid}>
            {/* ── Left col ─────────────────────────────────────── */}
            <div className={styles.leftCol}>
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>
                  <BsPersonBadge size={16} /> Personal &amp; Contact Credentials
                </h2>

                {/* Row: fullName + email */}
                <div className={styles.formRow}>
                  <Input
                    label="FULL NAME"
                    hint="REQUIRED"
                    name="fullName"
                    value={form.fullName || ""}
                    onChange={handleChange}
                    leftIcon={<FiUser size={14} />}
                    placeholder="Your full name"
                  />
                  <Input
                    label="PRIMARY EMAIL"
                    hint={
                      <span className={styles.verifiedHint}>
                        <BsCheckCircleFill size={11} /> VERIFIED
                      </span>
                    }
                    name="email"
                    type="email"
                    value={form.email || ""}
                    onChange={handleChange}
                    leftIcon={<FiMail size={14} />}
                    placeholder="your@email.com"
                  />
                </div>

                {/* Row: phone + birthday */}
                <div className={styles.formRow}>
                  <Input
                    label="PHONE NUMBER"
                    name="phone"
                    value={form.phone || ""}
                    onChange={handleChange}
                    leftIcon={<FiPhone size={14} />}
                    placeholder="+84 000 000 000"
                  />
                  <Input
                    label="DATE OF BIRTH"
                    hint="MM-DD-YYYY"
                    name="birthday"
                    type="date"
                    value={
                      form.birthday
                        ? new Date(form.birthday).toISOString().slice(0, 10)
                        : ""
                    }
                    onChange={handleChange}
                    leftIcon={<FiCalendar size={14} />}
                  />
                </div>

                {/* Gender */}
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>GENDER IDENTITY</label>
                  <div className={styles.genderRow}>
                    {Object.values(GENDER).map((g) => (
                      <label key={g} className={styles.radioLabel}>
                        <span
                          className={`${styles.radioCircle} ${form.gender === g ? styles.radioActive : ""}`}
                          onClick={() => handleGender(g)}
                          role="radio"
                          aria-checked={form.gender === g}
                          tabIndex={0}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleGender(g)
                          }
                        />
                        {g}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Address */}
                <div className={styles.formGroup}>
                  <Input
                    label="REGISTERED ADDRESS / PHYSICAL STATION"
                    name="address"
                    value={form.address || ""}
                    onChange={handleChange}
                    leftIcon={<FiMapPin size={14} />}
                    placeholder="Street, District, City, Country"
                  />
                </div>

                {/* Bio */}
                <div className={styles.formGroup}>
                  <div className={styles.bioLabelRow}>
                    <label className={styles.fieldLabel}>
                      <FiAlignLeft size={12} /> SYSTEM OPERATOR BIO
                    </label>
                    <span className={styles.bioCount}>{bioLen} / 500</span>
                  </div>
                  <textarea
                    name="bio"
                    className={styles.textarea}
                    value={form.bio || ""}
                    onChange={handleChange}
                    maxLength={500}
                    rows={4}
                    placeholder="Short bio about yourself…"
                  />
                </div>
              </div>
            </div>

            {/* ── Right col ────────────────────────────────────── */}
            <div className={styles.rightCol}>
              {/* Socials */}
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>
                  <BsGlobe2 size={15} /> External Relays &amp; Socials
                  <span className={styles.connectedBadge}>
                    {SOCIAL_FIELDS.filter((f) => form[f.key]).length} CONNECTED
                  </span>
                </h2>
                <div className={styles.socialsGrid}>
                  {SOCIAL_FIELDS.map(({ key, label, icon }) => (
                    <div key={key} className={styles.socialRow}>
                      <span className={styles.socialLabel}>
                        {icon} {label}
                      </span>
                      <input
                        type="url"
                        name={key}
                        value={form[key] || ""}
                        onChange={handleChange}
                        className={styles.socialInput}
                        placeholder="https://"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Security */}
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>
                  <BsShieldLock size={15} /> Security &amp; Passkeys
                  <span className={styles.twoFaBadge}>● 2FA: ACTIVE</span>
                </h2>

                <form onSubmit={handlePwSubmit} className={styles.pwForm}>
                  <Input
                    label="Current Password"
                    name="currentPassword"
                    type="password"
                    value={pwForm.currentPassword}
                    onChange={handlePwChange}
                    error={pwErrors.currentPassword}
                    leftIcon={<FiLock size={14} />}
                    placeholder="Enter current password"
                  />
                  <Input
                    label="New Password"
                    name="newPassword"
                    type="password"
                    value={pwForm.newPassword}
                    onChange={handlePwChange}
                    error={pwErrors.newPassword}
                    leftIcon={<FiLock size={14} />}
                    placeholder="Min. 6 characters"
                  />
                  <Input
                    label="Confirm New Password"
                    name="confirmNewPassword"
                    type="password"
                    value={pwForm.confirmNewPassword}
                    onChange={handlePwChange}
                    error={pwErrors.confirmNewPassword}
                    leftIcon={<FiLock size={14} />}
                    placeholder="Repeat new password"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    className={styles.passwordButton}
                    fullWidth
                    loading={pwSaving}
                    leftIcon={<FiLock size={14} />}
                  >
                    Change Password
                  </Button>
                </form>
              </div>
            </div>
          </div>

          {/* ══ Footer action bar ════════════════════════════════ */}
          <div className={styles.actionBar}>
            <span onClick={handleLogout} className={styles.syncNote}>
              <FiLogOut size={18} />
              Logout
            </span>
            <div className={styles.actionBtns}>
              <Button
                variant="ghost"
                onClick={handleDiscard}
                leftIcon={<FiRefreshCw size={14} />}
              >
                Discard Changes
              </Button>
              <Button
                variant="primary"
                className={styles.saveButton}
                onClick={handleSave}
                loading={saving}
                leftIcon={<FiSave size={14} />}
              >
                Save &amp; Update Profile
              </Button>
            </div>
          </div>
        </div>
      </div>
      {showAvatarModal && (
        <AvatarUpload
          onDone={handleAvatarDone}
          onClose={() => setShowAvatarModal(false)}
        />
      )}
      {showPublisherModal && (
        <ActivatePublisherModal
          onSuccess={() => {
            setShowPublisherModal(false);
            showToast("Publisher role activated successfully!");
            // DEF-016
            setProfile((prev) => ({
              ...prev,
              roles: [...(prev.roles || []), { name: ROLE.PUBLISHER }],
            }));
          }}
          onClose={() => setShowPublisherModal(false)}
        />
      )}
      {showTopUpModal && (
        <TopUpModal
          balance={profile.balance ?? 0}
          displayBalance={spendableBalance(profile)}
          onClose={() => setShowTopUpModal(false)}
          onBalanceChanged={(newBalance) => {
            setProfile((prev) => ({ ...prev, balance: newBalance }));
            setShowTopUpModal(false);
            showToast(
              `Top-up successful. New balance: ${newBalance.toLocaleString("en-US")} VND`,
            );
          }}
        />
      )}
    </>
  );
};

export default ProfilePage;
