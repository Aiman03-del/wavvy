/**
 * Small YouTube thumbnails for slow mobile data.
 * hqdefault is 480x360 (~21 kB); mqdefault is 320x180 (~10 kB) and is
 * still sharp for every cover/card/row size used in the UI.
 * Stored URLs may still say hqdefault — rewrite at display time.
 */
export function smallThumb(url?: string | null): string {
  if (!url) return "";
  return url.replace(
    /(i\.ytimg\.com\/vi\/[^/]+\/)(?:maxresdefault|sddefault|hqdefault)(\.jpg)/,
    "$1mqdefault$2"
  );
}
