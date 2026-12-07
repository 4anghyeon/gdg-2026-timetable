"use client";

import { useEffect, useState } from "react";

/** 값이 delay(ms) 동안 바뀌지 않으면 그 값을 반환합니다. */
export function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
