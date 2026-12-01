// L'ora corrente, aggiornata ogni minuto: «aperto ora» non deve restare fermo a quando si è aperta la schermata.
import { useEffect, useState } from 'react';

export function useNow(intervalMs = 60_000, fixed?: Date): Date {
  const [now, setNow] = useState(() => fixed ?? new Date());
  useEffect(() => {
    if (fixed) return undefined;
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [fixed, intervalMs]);
  return fixed ?? now;
}
