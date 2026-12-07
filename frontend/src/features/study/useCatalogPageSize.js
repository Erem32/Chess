import { useCallback, useLayoutEffect, useState } from "react";

// Match the catalog card height and gap in LessonsPage.css.
export function useCatalogPageSize({ singleColumn = false } = {}) {
  const [container, setContainer] = useState(null);
  const [pageSize, setPageSize] = useState(1);
  const ref = useCallback((node) => setContainer(node), []);

  useLayoutEffect(() => {
    if (!container) return;
    function measure() {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const height = container.clientHeight;
      const columns = singleColumn ? 1 : window.innerWidth <= 700 ? 1 : window.innerWidth <= 900 ? 2 : window.innerWidth < 1500 ? 3 : 4;
      const cardHeight = singleColumn ? (window.innerWidth <= 700 ? 4.5 : 3.5) : window.innerHeight <= 650 ? 4.5 : 6;
      const gap = singleColumn ? 0 : 0.65;
      const rows = Math.max(1, Math.floor((height + gap * rem) / ((cardHeight + gap) * rem)));
      setPageSize(columns * rows);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [container, singleColumn]);
  return [ref, pageSize];
}
