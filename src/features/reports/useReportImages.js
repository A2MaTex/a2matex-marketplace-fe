import { useEffect, useRef, useState } from "react";
import { uploadReportImage } from "./reportApi";

export const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export function useReportImages() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const current = useRef([]);
  const uploads = useRef(new Map());

  useEffect(() => {
    const inflight = uploads.current;
    return () => {
      inflight.forEach((controller) => controller.abort());
      inflight.clear();
      current.current.forEach(({ preview }) => URL.revokeObjectURL(preview));
    };
  }, []);

  const update = (change) => {
    current.current = change(current.current);
    setItems(current.current);
  };

  const upload = async (item) => {
    if (uploads.current.has(item.id)) return;
    const controller = new AbortController();
    uploads.current.set(item.id, controller);
    const patchItem = (patch) => update((all) => all.map((entry) =>
      entry.id === item.id ? { ...entry, ...patch } : entry));
    patchItem({ state: "uploading", progress: 0 });
    try {
      const staticId = await uploadReportImage(item.file, controller.signal, (event) => {
        if (controller.signal.aborted) return;
        const progress = Math.min(99, Math.round(event.loaded / (event.total || item.file.size) * 100));
        patchItem({ progress });
      });
      if (!controller.signal.aborted) patchItem({ staticId, state: "uploaded" });
    } catch {
      if (!controller.signal.aborted) patchItem({ state: "failed" });
    } finally {
      uploads.current.delete(item.id);
    }
  };

  const add = (files) => {
    const errors = [];
    const next = [];
    for (const file of files) {
      if (!imageTypes.includes(file.type) || file.size === 0 || file.size > MAX_IMAGE_SIZE) {
        errors.push(`${file.name}: Choose a JPEG, PNG or WebP image up to 5 MiB.`);
        continue;
      }
      if (current.current.length + next.length >= MAX_IMAGES) {
        errors.push("You can attach up to five images.");
        break;
      }
      next.push({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), state: "uploading", progress: 0 });
    }
    setError(errors.join(" ") || null);
    if (next.length) {
      update((all) => [...all, ...next]);
      next.forEach(upload);
    }
  };

  const remove = (item) => {
    uploads.current.get(item.id)?.abort();
    URL.revokeObjectURL(item.preview);
    update((all) => all.filter(({ id }) => id !== item.id));
    setError(null);
  };

  return { items, error, add, remove, retry: upload };
}
