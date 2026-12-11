const pad = (n: number) => String(n).padStart(2, '0');

/**
 * ISO timestamp → value for an <input type="datetime-local">, in the
 * browser's time zone, to the minute.
 */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Value from an <input type="datetime-local"> → ISO timestamp, or '' if invalid. */
export function localInputToIso(local: string): string {
  // "YYYY-MM-DDTHH:mm" without a zone is parsed as local time.
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}
