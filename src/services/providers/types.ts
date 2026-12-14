import type { AssetQuote, DataQuality } from "@/lib/types";

/** Datos parciales que aporta un proveedor real para un símbolo. */
export type QuotePatch = Partial<
  Pick<
    AssetQuote,
    "price" | "change1d" | "change1w" | "change1m" | "volume" | "marketCap" | "spark" | "history" | "logo"
  >
> & { quality: DataQuality; source: string; sparkIsDaily?: boolean };

export interface ProviderResult {
  id: string;
  label: string;
  patches: Record<string, QuotePatch>;
  error?: string;
}
