import { useEffect, useState } from "react";

// Current time, refreshed every minute, so countdowns like "Empieza en 40 min" stay current
export const useNow = (intervalMs: number = 60000) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};
