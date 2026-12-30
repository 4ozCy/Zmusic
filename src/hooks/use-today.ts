import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Today's date. Android can keep the app open for days, so this looks again on each return. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const subscription = AppState.addEventListener('change', () => {
      const now = new Date();
      setToday((shown) => (shown.toDateString() === now.toDateString() ? shown : now));
    });
    return () => subscription.remove();
  }, []);
  return today;
}
