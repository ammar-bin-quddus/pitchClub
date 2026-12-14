import type { CSSProperties } from "react";

/** Apply the tenant's accent at the tenant layout boundary. */
export function tenantTheme(brandColor?: string): CSSProperties {
  return { "--brand": brandColor ?? "#2F80ED" } as CSSProperties;
}
