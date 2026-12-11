import { useRef } from "react";
import { FiImage, FiRefreshCw, FiX } from "react-icons/fi";
import { imageTypes, MAX_IMAGES } from "./useReportImages";
import styles from "./Reports.module.css";


export default function ReportImageUploader({ images, disabled, serverError }) {
  const fileInput = useRef(null);
  const full = images.items.length === MAX_IMAGES;
  return (
    <section className={styles.field} aria-label="Report attachments">
      <div className={styles.fieldHeading}>
        <strong>Images <span className={styles.muted}>(optional)</span></strong>
        <span>{images.items.length} / {MAX_IMAGES}</span>
      </div>
      <div
        className={styles.dropZone}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!disabled && !full) images.add(event.dataTransfer.files);
        }}
      >
        <input
          ref={fileInput}
          hidden
          type="file"
          multiple
          accept={imageTypes.join(",")}
          disabled={disabled || full}
          onChange={(event) => {
            images.add(event.target.files);
            event.target.value = "";
          }}
        />
        <button type="button" className={styles.button} disabled={disabled || full} onClick={() => fileInput.current.click()}>
          <FiImage aria-hidden="true" /> Choose images
        </button>
        <small>Drop JPEG, PNG or WebP images here. Up to 5 MiB each.</small>
      </div>
      {images.error || serverError ? <p className={styles.fieldError} role="alert">{images.error || serverError}</p> : null}
      {images.items.length ? (
        <ul className={styles.uploads}>
          {images.items.map((item) => (
            <li key={item.id}>
              <img src={item.preview} alt="" />
              <div className={styles.uploadName}>
                <strong>{item.file.name}</strong>
                {item.state === "uploading" ? (
                  <progress aria-label={`Uploading ${item.file.name}`} max="100" value={item.progress} />
                ) : item.state === "failed" ? (
                  <small className={styles.fieldError}>Upload failed</small>
                ) : <small>Uploaded</small>}
              </div>
              {item.state === "failed" ? (
                <button type="button" className={styles.iconButton} disabled={disabled} aria-label={`Retry ${item.file.name}`} onClick={() => images.retry(item)}>
                  <FiRefreshCw aria-hidden="true" />
                </button>
              ) : null}
              <button type="button" className={styles.iconButton} disabled={disabled} aria-label={`Remove ${item.file.name}`} onClick={() => images.remove(item)}>
                <FiX aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
