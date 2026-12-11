import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiCalendar,
  FiGithub,
  FiGlobe,
  FiInstagram,
  FiLinkedin,
  FiLock,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiPhone,
  FiTrash2,
  FiTwitter,
  FiUpload,
  FiUser,
} from "react-icons/fi";
import { BsRocketTakeoff } from "react-icons/bs";
import {
  Button,
  Card,
  FormField,
  Skeleton,
  Textarea,
  TextField,
  useToast,
} from "@/common/components/ui";
import { Avatar } from "@/common/components/common/Avatar";
import { userApi } from "@/common/api/user/userApi";
import { staticApi } from "@/common/api/static/staticApi";
import { cacheImage } from "@/lib/cache";
import { useAuthStore } from "@/features/auth/store/authStore";
import { authApi } from "@/features/auth/api/authApi";
import { getApiErrorMessage, getErrorMessage } from "@lib/errorMessageHandler";
import ROLE from "@/constants/roles";
import GENDER from "@/constants/gender";
import { profileApi } from "../api/profileApi";
import AvatarUpload from "../components/AvatarUpload";
import ActivatePublisherModal from "../components/ActivatePublisherModal";
import AccountLayout from "../components/account/AccountLayout";
import styles from "./ProfilePage.module.css";
// DEF-035

const SOCIAL_FIELDS = [
  { key: "website", label: "Website", icon: <FiGlobe /> },
  { key: "github", label: "GitHub", icon: <FiGithub /> },
  { key: "twitter", label: "X / Twitter", icon: <FiTwitter /> },
  { key: "linkedin", label: "LinkedIn", icon: <FiLinkedin /> },
  { key: "instagram", label: "Instagram", icon: <FiInstagram /> },
];

/** Profile fields that the save bar tracks. */
const EDITABLE_KEYS = [
  "fullName",
  "email",
  "phone",
  "birthday",
  "gender",
  "address",
  "bio",
  "website",
  "github",
  "twitter",
  "linkedin",
  "instagram",
  "avatarStaticId",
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

const toDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

/* ── component ───────────────────────────────────────────────── */
const ProfilePage = () => {
  const initProfile = { ...EMPTY_PROFILE, ...useAuthStore((s) => s.user) };

  const [profile, setProfile] = useState(initProfile);
  const [avatar, setAvatar] = useState(useAuthStore((s) => s.avatarBlob));
  const [form, setForm] = useState(initProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showPublisherModal, setShowPublisherModal] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null); // local data-URL before save

  const [pwForm, setPwForm] = useState(EMPTY_PW);
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const navigate = useNavigate();

  const toast = useToast();
  const showToast = (msg, type = "success") =>
    type === "error" ? toast.error(msg) : toast.success(msg);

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

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error(error);
      useAuthStore.getState().logout();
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
        toast.error("Unable to load account information.");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [toast]);

  const dirty = useMemo(
    () =>
      EDITABLE_KEYS.some((key) => (form[key] ?? "") !== (profile[key] ?? "")) ||
      Boolean(avatarPreview),
    [form, profile, avatarPreview],
  );
  const isPublisher = profile.roles.some((role) => role.name === ROLE.PUBLISHER);

  if (loading) {
    return (
      <AccountLayout>
        <div className={styles.grid} aria-busy="true" aria-label="Loading profile">
          <Skeleton height={520} radius={16} />
          <Skeleton height={360} radius={16} />
        </div>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout avatarOverride={avatarPreview}>
      {!isPublisher && (
        <Card className={styles.publisherCta}>
          <span className={styles.ctaIcon} aria-hidden="true">
            <BsRocketTakeoff />
          </span>
          <div className={styles.ctaText}>
            <h2>Become a publisher</h2>
            <p>
              Build workflows in Studio, sell them on the Marketplace and earn Coin from
              every sale. You'll need to accept the Publisher Terms.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setShowPublisherModal(true)}>
            Activate publisher account
          </Button>
        </Card>
      )}

      <div className={styles.grid}>
        <div className={styles.mainCol}>
          <Card title="Personal information" description={`Member since ${joinedDate}`}>
            <div className={styles.formGrid}>
              <TextField
                label="Full name"
                name="fullName"
                required
                value={form.fullName || ""}
                onChange={handleChange}
                leftIcon={<FiUser />}
                placeholder="Your full name"
                autoComplete="name"
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                value={form.email || ""}
                onChange={handleChange}
                leftIcon={<FiMail />}
                placeholder="you@example.com"
                autoComplete="email"
              />
              <TextField
                label="Phone number"
                name="phone"
                type="tel"
                value={form.phone || ""}
                onChange={handleChange}
                leftIcon={<FiPhone />}
                placeholder="+84 912 345 678"
                autoComplete="tel"
              />
              <TextField
                label="Date of birth"
                name="birthday"
                type="date"
                value={toDateInput(form.birthday)}
                onChange={handleChange}
                leftIcon={<FiCalendar />}
              />
              <fieldset className={`${styles.gender} ${styles.span2}`}>
                <legend>Gender</legend>
                <div className={styles.genderOptions}>
                  {Object.values(GENDER).map((g) => (
                    <label key={g} className={styles.radio}>
                      <input
                        type="radio"
                        name="gender"
                        value={g}
                        checked={form.gender === g}
                        onChange={() => handleGender(g)}
                      />
                      {g}
                    </label>
                  ))}
                </div>
              </fieldset>
              <TextField
                className={styles.span2}
                label="Address"
                name="address"
                value={form.address || ""}
                onChange={handleChange}
                leftIcon={<FiMapPin />}
                placeholder="Street, district, city, country"
                autoComplete="street-address"
              />
              <FormField
                className={styles.span2}
                label="Bio"
                hint={`${bioLen} / 500 characters · shown on your public publisher page`}
              >
                <Textarea
                  name="bio"
                  value={form.bio || ""}
                  onChange={handleChange}
                  maxLength={500}
                  rows={4}
                  placeholder="A short introduction about yourself"
                />
              </FormField>
            </div>
          </Card>

          <Card
            title="Links"
            description={`${SOCIAL_FIELDS.filter((f) => form[f.key]).length} of ${SOCIAL_FIELDS.length} added`}
          >
            <div className={styles.formGrid}>
              {SOCIAL_FIELDS.map(({ key, label, icon }) => (
                <TextField
                  key={key}
                  label={label}
                  name={key}
                  type="url"
                  value={form[key] || ""}
                  onChange={handleChange}
                  leftIcon={icon}
                  placeholder="https://"
                />
              ))}
            </div>
          </Card>

          <div className={`${styles.saveBar} ${dirty ? styles.saveBarDirty : ""}`}>
            <p className={styles.saveText} role="status">
              {dirty ? "You have unsaved changes." : "All changes saved."}
            </p>
            <div className={styles.saveActions}>
              <Button variant="ghost" onClick={handleDiscard} disabled={!dirty || saving}>
                Discard
              </Button>
              <Button onClick={handleSave} loading={saving} disabled={!dirty}>
                Save changes
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.sideCol}>
          <Card title="Profile photo">
            <div className={styles.photo}>
              <span className={styles.photoPreview}>
                {avatarPreview ? (
                  <img src={avatarPreview} alt="New profile photo preview" />
                ) : form.avatarStaticId && avatar ? (
                  <Avatar blob={avatar} />
                ) : (
                  <FiUser aria-hidden="true" />
                )}
              </span>
              <div className={styles.photoActions}>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<FiUpload />}
                  onClick={() => setShowAvatarModal(true)}
                >
                  Upload photo
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<FiTrash2 />}
                  onClick={handleDeleteAvatar}
                  disabled={!form.avatarStaticId && !avatarPreview}
                >
                  Remove
                </Button>
              </div>
              <p className={styles.photoHint}>PNG, JPG or WEBP, up to 5 MB. Save to apply.</p>
            </div>
          </Card>

          <Card title="Password">
            <form onSubmit={handlePwSubmit} className={styles.pwForm} noValidate>
              <TextField
                label="Current password"
                name="currentPassword"
                type="password"
                value={pwForm.currentPassword}
                onChange={handlePwChange}
                error={pwErrors.currentPassword}
                leftIcon={<FiLock />}
                autoComplete="current-password"
              />
              <TextField
                label="New password"
                name="newPassword"
                type="password"
                value={pwForm.newPassword}
                onChange={handlePwChange}
                error={pwErrors.newPassword}
                leftIcon={<FiLock />}
                hint="6 to 100 characters."
                autoComplete="new-password"
              />
              <TextField
                label="Confirm new password"
                name="confirmNewPassword"
                type="password"
                value={pwForm.confirmNewPassword}
                onChange={handlePwChange}
                error={pwErrors.confirmNewPassword}
                leftIcon={<FiLock />}
                autoComplete="new-password"
              />
              <Button type="submit" variant="secondary" fullWidth loading={pwSaving}>
                Change password
              </Button>
            </form>
          </Card>

          <Button variant="ghost" leftIcon={<FiLogOut />} onClick={handleLogout} className={styles.signOut}>
            Sign out
          </Button>
        </div>
      </div>

      {showAvatarModal && (
        <AvatarUpload onDone={handleAvatarDone} onClose={() => setShowAvatarModal(false)} />
      )}
      {showPublisherModal && (
        <ActivatePublisherModal
          onSuccess={() => {
            setShowPublisherModal(false);
            showToast("Your publisher account is active.");
            // DEF-016
            setProfile((prev) => ({
              ...prev,
              roles: [...(prev.roles || []), { name: ROLE.PUBLISHER }],
            }));
            const store = useAuthStore.getState();
            store.setUser({
              ...store.user,
              roles: [...(store.user?.roles || []), { name: ROLE.PUBLISHER }],
            });
          }}
          onClose={() => setShowPublisherModal(false)}
        />
      )}
    </AccountLayout>
  );
};

export default ProfilePage;
