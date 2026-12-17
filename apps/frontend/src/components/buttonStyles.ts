export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const quiet = `${base} text-muted hover:bg-slate-100 hover:text-ink focus-visible:outline-accent`;

export const buttonStyles = {
  primary: `${base} bg-accent px-4 py-2 text-white hover:bg-accent-strong focus-visible:outline-accent`,
  secondary: `${base} border border-rule bg-white px-4 py-2 text-ink hover:bg-slate-50 focus-visible:outline-accent`,
  danger: `${base} bg-danger px-4 py-2 text-white hover:bg-red-900 focus-visible:outline-danger`,
  ghost: `${quiet} px-2.5 py-1.5`,
  icon: `${quiet} p-2`,
  ghostDanger: `${base} px-2.5 py-1.5 text-muted hover:bg-red-50 hover:text-danger focus-visible:outline-danger`,
};
