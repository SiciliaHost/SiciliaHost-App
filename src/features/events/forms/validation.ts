// La stessa forma di email che accetta il server.
export const isEmail = (value: string, max: number) =>
  value.trim().length <= max && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
