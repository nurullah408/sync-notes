import { useCallback, useEffect, useRef } from "react";

type AnyFunction = (...args: never[]) => void;

/**
 * Debounces `callback` by `delay` ms. A call still pending when the component
 * unmounts runs immediately instead of being dropped, so the last edit before
 * navigating away is still saved.
 */
export function useDebouncedCallback<T extends AnyFunction>(
  callback: T,
  delay: number,
) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<(() => void) | null>(null);

  const debouncedCallback = useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const run = () => {
        timeoutRef.current = null;
        pendingRef.current = null;
        callback(...args);
      };
      pendingRef.current = run;
      timeoutRef.current = setTimeout(run, delay);
    },
    [callback, delay],
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      // Flush, don't drop: `run` clears both refs before calling back.
      pendingRef.current?.();
    };
  }, []);

  return debouncedCallback;
}
