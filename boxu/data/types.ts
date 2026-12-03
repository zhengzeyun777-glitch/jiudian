export interface HotelMetric {
  reason?: string | null;
  previousReason?: string | null;
  name: string;
  label: { en: string; "zh-CN": string };
  unit: string;
  decimals: number;
  sql: string;
  comparison: string;
  value: number | null;
  previous: number | null;
  series: (number | null)[];
}
export interface HotelSnapshot {
  status: "ready" | "incomplete" | "missing" | "unavailable" | "error";
  hotel?: {
    id: string;
    name: string;
    timezone: string;
    currency: string;
    demo?: boolean;
  };
  cutoff?: string;
  sourceType?: string;
  tables?: {
    name: string;
    description: string;
    fields: Record<string, string>;
  }[];
  metrics?: HotelMetric[];
  knownGaps?: string[];
}
