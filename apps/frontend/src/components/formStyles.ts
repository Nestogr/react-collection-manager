export const controlClass =
  "rounded-md border border-rule bg-white px-3 py-2 text-ink placeholder:text-slate-400 focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30";

export const fieldClass = `w-full ${controlClass}`;

export const labelClass = "text-sm font-medium text-ink";

export const errorClass = "text-sm text-danger";

export const linkClass = "font-medium text-accent underline underline-offset-2";

export function fieldErrorProps(id: string, error: string | null | undefined) {
  return error
    ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` }
    : { "aria-invalid": undefined, "aria-describedby": undefined };
}
