import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "../utils/motion";

const HIGHLIGHT_KEYFRAMES: Keyframe[] = [
  { backgroundColor: "rgb(43 93 107 / 0.14)" },
  { backgroundColor: "rgb(43 93 107 / 0)" },
];

export function useHighlight(ref: RefObject<HTMLElement | null>, token: number | null) {
  useEffect(() => {
    const element = ref.current;
    if (token === null || !element) return;

    const reduceMotion = prefersReducedMotion();
    element.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    if (!reduceMotion) {
      element.animate(HIGHLIGHT_KEYFRAMES, { duration: 1600, easing: "ease-out" });
    }
  }, [ref, token]);
}
