import { useId, useState, type Ref } from "react";
import { ImagePlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, resolveImageUrl } from "../utils/images";
import { buttonStyles } from "./buttonStyles";
import { errorClass, fieldClass, fieldErrorProps, labelClass } from "./formStyles";

export type ImageValue =
  | { kind: "link"; url: string }
  | { kind: "upload"; path: string }
  | { kind: "file"; file: File; previewUrl: string };

interface ImageFieldProps {
  value: ImageValue;
  linkError: string | null;
  linkInputRef: Ref<HTMLInputElement>;
  onChange: (value: ImageValue) => void;
}

const NO_IMAGE: ImageValue = { kind: "link", url: "" };

export function ImageField({ value, linkError, linkInputRef, onChange }: ImageFieldProps) {
  const { t } = useTranslation();
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputId = useId();
  const linkInputId = useId();
  const fileErrorId = useId();
  const previewUrl =
    value.kind === "file"
      ? value.previewUrl
      : value.kind === "upload"
        ? resolveImageUrl(value.path)
        : value.url.trim() || null;
  const hasImage = previewUrl !== null;

  function chooseFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setFileError(t("imageField.wrongType"));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFileError(t("imageField.tooLarge", { maxMb: MAX_IMAGE_BYTES / (1024 * 1024) }));
      return;
    }
    setFileError(null);
    replaceValue({ kind: "file", file, previewUrl: URL.createObjectURL(file) });
  }

  function replaceValue(next: ImageValue) {
    if (value.kind === "file") URL.revokeObjectURL(value.previewUrl);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={`${labelClass} mb-1.5`}>
        {t("imageField.label")}{" "}
        <span className="font-normal text-muted">{t("common.optional")}</span>
      </legend>

      <div className="flex flex-wrap items-start gap-4">
        {previewUrl && (
          <img
            src={previewUrl}
            alt={t("imageField.previewAlt")}
            className="size-20 shrink-0 rounded-md border border-rule bg-slate-50 object-cover"
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={fileInputId}
              className={`${buttonStyles.secondary} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent`}
            >
              <ImagePlus size={16} aria-hidden="true" />
              {value.kind === "link" ? t("imageField.upload") : t("imageField.uploadAnother")}
              <input
                id={fileInputId}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                onChange={(event) => {
                  chooseFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
                aria-describedby={fileError ? fileErrorId : undefined}
                className="sr-only"
              />
            </label>
            {hasImage && (
              <button
                type="button"
                onClick={() => {
                  setFileError(null);
                  replaceValue(NO_IMAGE);
                }}
                className={buttonStyles.ghost}
              >
                <X size={16} aria-hidden="true" />
                {t("imageField.remove")}
              </button>
            )}
          </div>

          {value.kind === "file" && (
            <p className="text-sm break-all text-muted">{value.file.name}</p>
          )}

          {value.kind === "link" && (
            <>
              <label htmlFor={linkInputId} className="text-sm text-muted">
                {t("imageField.linkLabel")}
              </label>
              <input
                ref={linkInputRef}
                id={linkInputId}
                type="url"
                inputMode="url"
                maxLength={255}
                value={value.url}
                placeholder="https://"
                onChange={(event) => onChange({ kind: "link", url: event.target.value })}
                {...fieldErrorProps(linkInputId, linkError)}
                className={fieldClass}
              />
              {linkError && (
                <p id={`${linkInputId}-error`} role="alert" className={errorClass}>
                  {linkError}
                </p>
              )}
            </>
          )}

          {fileError && (
            <p id={fileErrorId} role="alert" className={errorClass}>
              {fileError}
            </p>
          )}
        </div>
      </div>
    </fieldset>
  );
}
