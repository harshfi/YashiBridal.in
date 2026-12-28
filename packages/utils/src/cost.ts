import {
  INDIA_ESTIMATED_RATES_PAISE,
  INTERNATIONAL_FALLBACK_RATE_PAISE,
} from "@repo/config";
import type { CampaignCostEstimate, TemplateCategory } from "@repo/types";

export function estimateCampaignCost(params: {
  countryCounts: Array<{ country: string; count: number }>;
  templateCategory: TemplateCategory;
  concurrency?: number;
  ratePerSecond?: number;
  customIndiaRatePaise?: Partial<Record<TemplateCategory, number>>;
}): CampaignCostEstimate {
  const indiaRate =
    params.customIndiaRatePaise?.[params.templateCategory] ??
    INDIA_ESTIMATED_RATES_PAISE[params.templateCategory];

  let eligibleCount = 0;
  let estimatedTotalInrPaise = 0;

  const countryBreakdown = params.countryCounts.map(({ country, count }) => {
    const normalizedCountry = country.toUpperCase() || "IN";
    const unitCostInrPaise =
      normalizedCountry === "IN" ? indiaRate : INTERNATIONAL_FALLBACK_RATE_PAISE;
    const subtotalInrPaise = count * unitCostInrPaise;
    eligibleCount += count;
    estimatedTotalInrPaise += subtotalInrPaise;
    return {
      country: normalizedCountry,
      count,
      unitCostInrPaise,
      subtotalInrPaise,
    };
  });

  const effectiveRatePerSec = Math.max(1, params.ratePerSecond ?? (params.concurrency ?? 5) * 4);
  const estimatedDurationMinutes = Math.max(
    1,
    Math.ceil(eligibleCount / effectiveRatePerSec / 60)
  );

  return {
    eligibleCount,
    templateCategory: params.templateCategory,
    countryBreakdown,
    estimatedTotalInrPaise,
    estimatedDurationMinutes,
    disclaimer:
      "Estimated cost based on configured Meta per-message rate card (India estimates: Marketing ~₹0.86, Utility/Auth ~₹0.12 per delivered message). Actual charges depend on Meta billing, recipient country, and open 24h/72h windows.",
    isEstimate: true,
  };
}
