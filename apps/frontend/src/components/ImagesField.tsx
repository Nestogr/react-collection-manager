import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MAX_ITEM_IMAGES } from "shared";
import {
  ACCEPTED_IMAGE_TYPES,
  isHttpLink,
  MAX_IMAGE_BYTES,
  resolveImageUrl,
} from "../utils/images";
import { fileImage, remoteImage, type ImageEntry } from "../utils/imageEntries";
import { buttonStyles } from "./buttonStyles";
import { errorClass, fieldClass, labelClass } from "./formStyles";

interface ImagesFieldProps {
  value: ImageEntry[];
  onChange: (value: ImageEntry[]) => void;
}

export function ImagesField({ value, onChange }: ImagesFieldProps) {
  const { t } = useTranslation();
  const [message, setMessage] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputId = useId();
  const linkInputId = useId();
  const messageId = useId();
  const latest = useRef(value);

  useEffect(() => {
    latest.current = value;
  }, [value]);

  useEffect(
    () => () => {
      for (const entry of latest.current) {
        if (entry.kind === "file") URL.revokeObjectURL(entry.previewUrl);
      }
    },
    []
  );

  const isFull = value.length >= MAX_ITEM_IMAGES;

  function addFiles(files: File[]) {
    const accepted: ImageEntry[] = [];
    let error: string | null = null;
    for (const file of files) {
      if (value.length + accepted.length >= MAX_ITEM_IMAGES) {
        error = t("imageField.tooMany", { max: MAX_ITEM_IMAGES });
        break;
      }
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        error = t("imageField.wrongType");
      } else if (file.size > MAX_IMAGE_BYTES) {
        error = t("imageField.tooLarge", { maxMb: MAX_IMAGE_BYTES / (1024 * 1024) });
      } else {
        accepted.push(fileImage(file));
      }
    }
    setMessage(error);
    if (accepted.length > 0) onChange([...value, ...accepted]);
  }

  function addLink() {
    const trimmed = link.trim();
    if (trimmed === "") return;
    if (!isHttpLink(trimmed) || trimmed.length > 255) {
      setMessage(t("items.imageLinkInvalid"));
      return;
    }
    if (isFull) {
      setMessage(t("imageField.tooMany", { max: MAX_ITEM_IMAGES }));
      return;
    }
    setMessage(null);
    setLink("");
    onChange([...value, remoteImage(trimmed)]);
  }

  function remove(index: number) {
    const entry = value[index];
    if (entry?.kind === "file") URL.revokeObjectURL(entry.previewUrl);
    setMessage(null);
    onChange(value.filter((_, position) => position !== index));
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    addFiles([...event.dataTransfer.files]);
  }

  function handlePaste(event: ClipboardEvent) {
    const files = [...event.clipboardData.files].filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    event.preventDefault();
    addFiles(files);
  }

  return (
    <fieldset
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`flex flex-col gap-3 rounded-md border border-dashed p-3 transition-colors ${
        isDragging ? "border-accent bg-slate-50" : "border-rule"
      }`}
    >
      <legend className={`${labelClass} px-1`}>
        {t("imageField.label")}{" "}
        <span className="font-normal text-muted">{t("common.optional")}</span>
      </legend>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {value.map((entry, index) => (
            <li key={entry.key} className="flex flex-col gap-1">
              <div className="relative">
                <img
                  src={entry.kind === "file" ? entry.previewUrl : resolveImageUrl(entry.path)}
                  alt={t("imageField.previewAlt", { number: index + 1 })}
                  className="size-24 rounded-md border border-rule bg-slate-50 object-cover"
                />
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-xs text-[#fff]">
                    {t("imageField.cover")}
                  </span>
                )}
              </div>
              <div className="flex justify-between">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={t("imageField.moveEarlier", { number: index + 1 })}
                  className={buttonStyles.icon}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={t("imageField.remove", { number: index + 1 })}
                  className={buttonStyles.ghostDanger}
                >
                  <X size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={index === value.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={t("imageField.moveLater", { number: index + 1 })}
                  className={buttonStyles.icon}
                >
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={fileInputId}
          aria-disabled={isFull}
          className={`${buttonStyles.secondary} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
            isFull ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <ImagePlus size={16} aria-hidden="true" />
          {t("imageField.upload")}
          <input
            id={fileInputId}
            type="file"
            multiple
            disabled={isFull}
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            onChange={(event) => {
              addFiles([...(event.target.files ?? [])]);
              event.target.value = "";
            }}
            aria-describedby={message ? messageId : undefined}
            className="sr-only"
          />
        </label>
        <p className="text-sm text-muted">{t("imageField.dropHint")}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkInputId} className="text-sm text-muted">
          {t("imageField.linkLabel")}
        </label>
        <div className="flex gap-2">
          <input
            id={linkInputId}
            type="url"
            inputMode="url"
            maxLength={255}
            value={link}
            placeholder="https://"
            disabled={isFull}
            onChange={(event) => setLink(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addLink();
              }
            }}
            aria-describedby={message ? messageId : undefined}
            className={fieldClass}
          />
          <button
            type="button"
            disabled={isFull || link.trim() === ""}
            onClick={addLink}
            className={`${buttonStyles.secondary} shrink-0 whitespace-nowrap`}
          >
            <Plus size={16} aria-hidden="true" />
            {t("imageField.addLink")}
          </button>
        </div>
      </div>

      {message && (
        <p id={messageId} role="alert" className={errorClass}>
          {message}
        </p>
      )}
    </fieldset>
  );
}
