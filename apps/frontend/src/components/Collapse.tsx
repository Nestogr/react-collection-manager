import type { ReactNode, TransitionEvent } from "react";

interface CollapseProps {
  open: boolean;
  onClosed?: () => void;
  children: ReactNode;
}

export function Collapse({ open, onClosed, children }: CollapseProps) {
  function handleTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (
      !open &&
      event.target === event.currentTarget &&
      event.propertyName === "grid-template-rows"
    ) {
      onClosed?.();
    }
  }

  return (
    <div
      inert={!open}
      onTransitionEnd={handleTransitionEnd}
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
