import { useEffect, useState } from "react";

const QUERY = "(pointer: coarse)";

export function useTouchDevice() {
  const [touch, setTouch] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setTouch(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return touch;
}
