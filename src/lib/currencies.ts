export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED"

export interface CurrencyConfig {
  code: CurrencyCode
  symbol: string
  name: string
  standardFxRateToINR: number // e.g. 1 USD = 87.50 INR
  locale: string
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: "INR",
    symbol: "₹",
    name: "Indian Rupee",
    standardFxRateToINR: 1.0,
    locale: "en-IN",
  },
  USD: {
    code: "USD",
    symbol: "$",
    name: "US Dollar",
    standardFxRateToINR: 87.5,
    locale: "en-US",
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    name: "Euro",
    standardFxRateToINR: 95.0,
    locale: "de-DE",
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    name: "British Pound",
    standardFxRateToINR: 112.0,
    locale: "en-GB",
  },
  AED: {
    code: "AED",
    symbol: "AED",
    name: "UAE Dirham",
    standardFxRateToINR: 23.8,
    locale: "ar-AE",
  },
}

/**
 * Format any currency amount according to its local format and symbol
 */
export function formatCurrency(amount: number, currency: CurrencyCode = "INR"): string {
  const cfg = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES.INR
  
  if (currency === "INR") {
    return "₹" + Math.round(amount).toLocaleString("en-IN")
  }
  
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

/**
 * Convert any foreign currency amount to base INR
 */
export function convertToINR(amount: number, currency: CurrencyCode = "INR", customRate?: number): number {
  if (currency === "INR") return amount
  const rate = customRate || SUPPORTED_CURRENCIES[currency]?.standardFxRateToINR || 1.0
  return Math.round(amount * rate)
}

/**
 * Convert base INR to a foreign currency
 */
export function convertFromINR(inrAmount: number, targetCurrency: CurrencyCode, customRate?: number): number {
  if (targetCurrency === "INR") return inrAmount
  const rate = customRate || SUPPORTED_CURRENCIES[targetCurrency]?.standardFxRateToINR || 1.0
  return Number((inrAmount / rate).toFixed(2))
}
