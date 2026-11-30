import { cloneElement, forwardRef, isValidElement, useId } from "react";
import { FiSearch } from "react-icons/fi";
import styles from "./Field.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Label + control + hint/error. The child control receives id and
 * aria-describedby / aria-invalid automatically.
 */
export function FormField({
  label,
  hint,
  error,
  required = false,
  className,
  children,
}) {
  const autoId = useId();
  const controlId = children?.props?.id ?? autoId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required: children.props.required ?? required,
        // Native elements do not accept the `invalid` prop.
        ...(typeof children.type === "string"
          ? {}
          : { invalid: Boolean(error) }),
      })
    : children;

  return (
    <div className={cx(styles.field, className)}>
      {label && (
        <label className={styles.label} htmlFor={controlId}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {control}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { invalid, className, leftIcon, ...rest },
  ref,
) {
  if (leftIcon) {
    return (
      <span className={cx(styles.withIcon, className)}>
        <span className={styles.leftIcon} aria-hidden="true">
          {leftIcon}
        </span>
        <input
          ref={ref}
          className={cx(styles.control, invalid && styles.invalid)}
          {...rest}
        />
      </span>
    );
  }
  return (
    <input
      ref={ref}
      className={cx(styles.control, invalid && styles.invalid, className)}
      {...rest}
    />
  );
});

export const Textarea = forwardRef(function Textarea(
  { invalid, className, rows = 4, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cx(
        styles.control,
        styles.textarea,
        invalid && styles.invalid,
        className,
      )}
      {...rest}
    />
  );
});

/** Native select. `options`: [{ value, label, disabled }] or pass <option> children. */
export const Select = forwardRef(function Select(
  { invalid, className, options, placeholder, children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cx(
        styles.control,
        styles.select,
        invalid && styles.invalid,
        className,
      )}
      {...rest}
    >
      {placeholder != null && (
        <option value="" disabled={rest.required}>
          {placeholder}
        </option>
      )}
      {options
        ? options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))
        : children}
    </select>
  );
});

export const SearchInput = forwardRef(function SearchInput(
  { label = "Search", placeholder = "Search…", className, ...rest },
  ref,
) {
  return (
    <Input
      ref={ref}
      type="search"
      aria-label={label}
      placeholder={placeholder}
      leftIcon={<FiSearch />}
      className={className}
      {...rest}
    />
  );
});

export const Checkbox = forwardRef(function Checkbox(
  { label, description, className, invalid, ...rest },
  ref,
) {
  return (
    <label className={cx(styles.choice, className)}>
      <input
        ref={ref}
        type="checkbox"
        className={cx(styles.checkbox, invalid && styles.invalid)}
        {...rest}
      />
      <span className={styles.choiceText}>
        <span>{label}</span>
        {description && (
          <span className={styles.choiceDescription}>{description}</span>
        )}
      </span>
    </label>
  );
});

export const Switch = forwardRef(function Switch(
  { label, checked, onChange, disabled, className, ...rest },
  ref,
) {
  return (
    <label className={cx(styles.choice, styles.switchRow, className)}>
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        disabled={disabled}
        className={styles.switch}
        onClick={() => onChange?.(!checked)}
        {...rest}
      >
        <span className={styles.switchThumb} />
      </button>
      {label && <span>{label}</span>}
    </label>
  );
});
