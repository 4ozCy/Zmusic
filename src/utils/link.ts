/**
 * The link in what someone pasted, or null. Share buttons put words around it ("Listen to X: https://..."),
 * and a typed one often has no https.
 */
export function linkIn(text: string): string | null {
  const link = /https?:\/\/\S+/i.exec(text)?.[0];
  if (link) return link;
  const typed = text.trim();
  return /^[\w-]+(\.[\w-]+)+\/\S+$/.test(typed) ? `https://${typed}` : null;
}
