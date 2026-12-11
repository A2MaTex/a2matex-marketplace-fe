import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import styles from "../styles/AuthPage.module.css";
import { Button, Checkbox, TextField } from "@/common/components/ui";
import AuthPageLayout from "../components/AuthPageLayout";

import { FiUser, FiLock } from "react-icons/fi";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { authApi } from "../api/authApi";
import { ERROR_MESSAGES, getErrorMessage } from "@lib/errorMessageHandler";
import { useSocialLogin } from "../hooks/useSocialLogin";
import { isAccountUsesSocialLoginError } from "../api/socialLoginErrors";
import { getSafeReturnTo } from "../api/safeReturnTo";
import { userApi } from "@api/user/userApi";
import ROLE from "@/constants/roles";

const ACCOUNT_USES_SOCIAL_LOGIN_MESSAGE =
  "This account uses social sign-in. Choose Google or GitHub below.";
const NETWORK_ERROR =
  "We could not reach the server. Check your connection and try again.";

const ADMIN_HOME = "/admin/submissions";

const UserIcon = (props) => <FiUser size={16} {...props} />;
const LockIcon = (props) => <FiLock size={16} {...props} />;
const GitHubIcon = (props) => <FaGithub size={18} {...props} />;
const GoogleIcon = (props) => <FcGoogle size={18} {...props} />;
/* ── Validation ── */
const validate = ({ account, password }) => {
  const errors = {};
  if (!account.trim()) errors.account = "Enter your username or email.";
  if (!password) errors.password = "Enter your password.";
  return errors;
};

/* ── Component ── */
const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = getSafeReturnTo(location.search);
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    account: "",
    password: "",
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const socialLogin = useSocialLogin(returnTo);
  const [serverError, setServerError] = useState(
    searchParams.get("reason") === "session-expired"
      ? ERROR_MESSAGES["Error.SessionExpired"]
      : "",
  );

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
      await authApi.login(form.account, form.password);
      let isAdmin = false;
      try {
        const { user } = await userApi.getMyProfile({ forceRefresh: true });
        isAdmin = Boolean(
          user.roles?.some((role) => role.name === ROLE.ADMIN),
        );
      } catch {
        // DEF-008
      }
      navigate(returnTo !== "/" ? returnTo : isAdmin ? ADMIN_HOME : "/", {
        replace: true,
      });
    } catch (err) {
      console.error(err);
      if (isAccountUsesSocialLoginError(err)) {
        setServerError(ACCOUNT_USES_SOCIAL_LOGIN_MESSAGE);
        return;
      }

      const error = getErrorMessage({
        message: err?.response?.data?.message,
      });
      // getErrorMessage returns null when the request never reached the backend.
      if (!error) {
        setServerError(NETWORK_ERROR);
        return;
      }
      if (error.isFormError) {
        setErrors(error.data);
      } else {
        setServerError(error.data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageLayout
      headline="Welcome back"
      headlineAccent="to A2MaTeX."
      description="Sign in to buy tools, run them with the Launcher, or manage what you publish."
    >
      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.header}>
          <h2 className={styles.title} id="login-title">Sign in</h2>
          <p className={styles.subtitle}>Use your username or email and password.</p>
        </div>

        {location.state?.resetSuccess && !serverError && (
          <div className={styles.success} role="status">
            Your password was reset. Sign in with your new password.
          </div>
        )}

        {/* Server error */}
        {serverError && (
          <div className={styles.serverError} role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <TextField
            label="Username or email"
            name="account"
            autoComplete="username"
            leftIcon={<UserIcon />}
            value={form.account}
            onChange={handleChange}
            error={errors.account}
          />

          <TextField
            label="Password"
            labelAction={
              <Link to="/auth/forgot-password" className={styles.inlineLink}>
                Forgot password?
              </Link>
            }
            name="password"
            type="password"
            autoComplete="current-password"
            leftIcon={<LockIcon />}
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />

          <Checkbox
            name="remember"
            checked={form.remember}
            onChange={handleChange}
            label="Remember me on this device"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Sign in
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

        {/* Switch to register */}
        <p className={styles.switchText}>
          New to A2MaTeX?{" "}
          <Link to="/register" className={styles.switchLink}>
            Create an account
          </Link>
        </p>
      </section>
    </AuthPageLayout>
  );
};

export default LoginPage;
