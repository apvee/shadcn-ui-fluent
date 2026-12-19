import { useLayoutEffect, useRef, useState } from "react";
import { currentPage, getHref, type Navigate } from "./navigation";

// A history entry can revisit the same component at a different scroll position.
function entryKey(): number {
  if (history.state?.catalogEntry != null) return history.state.catalogEntry;
  const catalogEntry = performance.timeOrigin + performance.now();
  history.replaceState({ ...history.state, catalogEntry }, "");
  return catalogEntry;
}

function restoreScroll(content: HTMLElement, top: number) {
  const inset = content.closest<HTMLElement>(".playground-scroll")!;
  inset.scrollTop = top;
  const pending = () => inset.scrollTop < top - 1 && content.querySelector("[data-page-loading]");
  if (!pending()) return;

  // A short skeleton can clamp the saved offset until the demo or reference loads.
  const controller = new AbortController();
  let applied = inset.scrollTop;
  const observer = new ResizeObserver(() => {
    if (inset.scrollTop !== applied) return stop();
    inset.scrollTop = top;
    applied = inset.scrollTop;
    if (!pending()) stop();
  });
  function stop() {
    observer.disconnect();
    controller.abort();
  }
  for (const event of ["wheel", "pointerdown", "keydown", "touchstart"]) {
    window.addEventListener(event, stop, { signal: controller.signal, capture: true, passive: true });
  }
  observer.observe(content);
  return stop;
}

export function useCatalogNavigation() {
  const [page, setPage] = useState(() => currentPage(location.search));
  const positions = useRef(new Map<number, number>());
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = content.current;
    if (!node) return; // Standalone sidebar preview.
    const inset = node.closest<HTMLElement>(".playground-scroll")!;
    let key = entryKey();
    // Native fragments, RestoreFragment and ApiReferenceHeading own anchored visits.
    const stop = location.hash ? undefined : restoreScroll(node, positions.current.get(key) ?? 0);
    const onPopState = () => {
      stop?.();
      positions.current.set(key, inset.scrollTop);
      const next = currentPage(location.search);
      if (getHref(next) === getHref(page)) {
        key = entryKey();
        if (!location.hash) inset.scrollTop = positions.current.get(key) ?? 0;
        return;
      }
      if (!location.hash) node.focus({ preventScroll: true });
      setPage(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      stop?.();
      window.removeEventListener("popstate", onPopState);
    };
  }, [page]);

  const navigate: Navigate = (event, destination) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const node = content.current!;
    const href = getHref(destination);
    if (href !== getHref(page) || location.hash) {
      positions.current.set(entryKey(), node.closest<HTMLElement>(".playground-scroll")!.scrollTop);
      history.pushState(null, "", href);
    } else {
      positions.current.delete(entryKey());
    }
    setPage({ ...destination });
    node.focus({ preventScroll: true });
  };

  return { page, navigate, content };
}
