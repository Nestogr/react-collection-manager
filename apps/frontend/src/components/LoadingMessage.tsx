export function LoadingMessage({ message }: { message: string }) {
  return (
    <p aria-live="polite" className="text-muted">
      {message}
    </p>
  );
}
