import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, TextField } from "@/common/components/ui";
import styles from "../styles/AuthPage.module.css";
import AuthPageLayout from "../components/AuthPageLayout";

import {
  FiUser,
  FiMail,
  FiLock,
  FiKey,
  FiShield,
} from "react-icons/fi";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { authApi } from "../api/authApi";
import { getErrorMessage, splitFieldErrors } from "@lib/errorMessageHandler";
import { useSocialLogin } from "../hooks/useSocialLogin";
import { isAccountUsesSocialLoginError } from "../api/socialLoginErrors";

const ACCOUNT_USES_SOCIAL_LOGIN_MESSAGE =
  "This email already signs in with Google or GitHub. Use that provider below instead of creating a password.";
const NETWORK_ERROR =
  "We could not reach the server. Check your connection and try again.";

/* ── Icons ── */
const UserIcon = (props) => <FiUser size={16} {...props} />;
const MailIcon = (props) => <FiMail size={16} {...props} />;
const LockIcon = (props) => <FiLock size={16} {...props} />;
const RefreshLockIcon = (props) => <FiKey size={16} {...props} />;
const ShieldCheckIcon = (props) => <FiShield size={16} {...props} />;
const GitHubIcon = (props) => <FaGithub size={18} {...props} />;
const GoogleIcon = (props) => <FcGoogle size={18} {...props} />;

/* ── Validation ── */
const validate = ({
  fullName,
  username,
  email,
  password,
  confirmPassword,
  code,
}) => {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Please enter your full name.";
  else if (fullName.trim().length > 255)
    // DEF-032
    errors.fullName = "Full name must be at most 255 characters long.";

  if (!username.trim()) errors.username = "Please enter your username.";
  else if (!/^[a-zA-Z0-9_]{3,20}$/.test(username))
    errors.username =
      "Username must be 3-20 characters long and contain only letters, numbers, and underscores.";

  if (!email.trim()) errors.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = "Invalid email address.";

  if (!password) errors.password = "Please enter your password.";
  else if (password.length < 6 || password.length > 100)
    // DEF-031
    errors.password = "Password must be 6–100 characters long.";

  if (!confirmPassword)
    errors.confirmPassword = "Please confirm your password.";
  else if (password !== confirmPassword)
    errors.confirmPassword = "Password and confirm password must match."; // MSG04

  if (!code.trim()) errors.code = "Please enter OTP.";
  else if (!/^\d{6}$/.test(code.trim())) errors.code = "OTP must be 6 digits.";

  return errors;
};

/* ── Component ── */
const RegisterPage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    code: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const socialLogin = useSocialLogin();

  // OTP cooldown: countdown in seconds (0 = can send)
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpSending, setOtpSending] = useState(false);
  const cooldownRef = useRef(null);

  // Clear interval on unmount
  useEffect(() => () => clearInterval(cooldownRef.current), []);

  const startCooldown = (seconds = 300) => {
    setOtpCooldown(seconds);
    cooldownRef.current = setInterval(() => {
      setOtpCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Error.AccountUsesSocialLogin reaches both calls on this page — the register OTP
  // and register itself — on a `path` of `account`, which this form does not have, so
  // it used to be written to state nothing reads and the user saw nothing at all.
  const showApiError = (err) => {
    if (isAccountUsesSocialLoginError(err)) {
      setServerError(ACCOUNT_USES_SOCIAL_LOGIN_MESSAGE);
      return;
    }

    const error = getErrorMessage({ message: err?.response?.data?.message });
    // getErrorMessage returns null when the request never reached the backend.
    if (!error) {
      setServerError(NETWORK_ERROR);
      return;
    }
    if (!error.isFormError) {
      setServerError(error.data);
      return;
    }

    const { fieldErrors, unmatched } = splitFieldErrors(
      error.data,
      Object.keys(form),
    );
    if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
    if (unmatched.length > 0) setServerError(unmatched.join(", "));
  };

  const handleSendOtp = async () => {
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setErrors((prev) => ({
        ...prev,
        email: "Enter a valid email address before requesting an OTP.",
      }));
      return;
    }
    setOtpSending(true);
    setServerError("");
    try {
      await authApi.sendOtp({ email: form.email });
      startCooldown(300);
    } catch (err) {
      console.error(err);
      showApiError(err);
    } finally {
      setOtpSending(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      await authApi.register(form);
      navigate("/login");
    } catch (err) {
      console.error(err);
      showApiError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageLayout
      headline="One account"
      headlineAccent="for the whole platform."
      description="Buy and run automation tools, or build and publish your own with Studio."
      wide
    >
      <section className={`${styles.card} ${styles.compact}`} aria-labelledby="register-title">
        <div className={styles.header}>
          <h2 className={styles.title} id="register-title">Create your account</h2>
          <p className={styles.subtitle}>
            We'll email you a verification code to confirm your address.
          </p>
        </div>

        {/* Server error */}
        {serverError && (
          <div className={styles.serverError} role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <div className={styles.fieldGrid}>
            <TextField
              label="Full name"
              name="fullName"
              autoComplete="name"
              leftIcon={<UserIcon />}
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
            />

            <TextField
              label="Username"
              name="username"
              autoComplete="username"
              leftIcon={<UserIcon />}
              value={form.username}
              onChange={handleChange}
              error={errors.username}
            />
          </div>

          <TextField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            leftIcon={<MailIcon />}
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />

          <div className={styles.fieldGrid}>
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              leftIcon={<LockIcon />}
              value={form.password}
              onChange={handleChange}
              error={errors.password}
            />

            <TextField
              label="Confirm password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              leftIcon={<RefreshLockIcon />}
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
            />
          </div>

          {/* OTP row */}
          <div className={styles.otpRow}>
            <div className={styles.otpInputWrap}>
              <TextField
                label="Verification code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                leftIcon={<ShieldCheckIcon />}
                value={form.code}
                onChange={handleChange}
                error={errors.code}
                maxLength={8}
              />
            </div>
            <div className={styles.otpBtnWrap}>
              <Button
                type="button"
                variant="secondary"
                size="md"
                loading={otpSending}
                disabled={otpCooldown > 0 || otpSending}
                onClick={handleSendOtp}
              >
                {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Send code"}
              </Button>
            </div>
          </div>

          {/* Terms checkbox */}
          <div className={styles.checkboxRow}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                name="agreed"
                checked={form.agreed}
                onChange={handleChange}
                className={styles.checkbox}
              />
              <span>
                I agree with{" "}
                <Link to="/terms" target="_blank" className={styles.link}>
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" className={styles.link}>
                  Privacy Policy
                </Link>{" "}
                of A2MaTeX.
              </span>
            </label>
            {errors.agreed && (
              <span className={styles.checkboxError} role="alert">
                {errors.agreed}
              </span>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Create account
          </Button>
        </form>

        {/* Divider */}
        <div className={styles.divider}>
          <span>or continue with</span>
        </div>

        {/* Social buttons */}
        <div className={styles.socialRow}>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<GoogleIcon />}
            loading={socialLogin.pendingProvider === "google"}
            disabled={Boolean(socialLogin.pendingProvider)}
            onClick={() => socialLogin.startLogin("google")}
          >
            Google
          </Button>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<GitHubIcon />}
            loading={socialLogin.pendingProvider === "github"}
            disabled={Boolean(socialLogin.pendingProvider)}
            onClick={() => socialLogin.startLogin("github")}
          >
            GitHub
          </Button>
        </div>
        {socialLogin.error && (
          <div className={styles.serverError} role="alert">
            {socialLogin.error}
          </div>
        )}

        {/* Switch to login */}
        <p className={styles.switchText}>
          Already have an account?{" "}
          <Link to="/login" className={styles.switchLink}>
            Sign in
          </Link>
        </p>
      </section>
    </AuthPageLayout>
  );
};

export default RegisterPage;
