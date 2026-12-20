import { useEffect, useState } from 'react';

/** Returns `value` only after it has stopped changing for `delay` ms (used for search-as-you-type). */
export default function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
