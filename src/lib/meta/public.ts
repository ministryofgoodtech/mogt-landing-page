/** Public Pixel ID only. The Conversions API token stays in server code. */
export function metaPixelId(): string | null {
  const value = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";
  return /^\d{8,20}$/.test(value) ? value : null;
}
