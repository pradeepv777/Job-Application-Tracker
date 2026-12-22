import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

interface CurrencyConfig {
  code: CurrencyCode;
  locale: string;
  label: string;
}

export const CURRENCY_OPTIONS: CurrencyConfig[] = [
  { code: 'INR', locale: 'en-IN', label: 'INR (₹)' },
  { code: 'USD', locale: 'en-US', label: 'USD ($)' },
  { code: 'EUR', locale: 'en-IE', label: 'EUR (€)' },
  { code: 'GBP', locale: 'en-GB', label: 'GBP (£)' },
];

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatCurrency: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = (localStorage.getItem('joblog_currency') || localStorage.getItem('trackr_currency')) as CurrencyCode | null;
    if (saved && CURRENCY_OPTIONS.some((c) => c.code === saved)) {
      return saved;
    }
    return 'INR';
  });

  useEffect(() => {
    localStorage.setItem('joblog_currency', currency);
  }, [currency]);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
  }, []);

  const formatCurrency = useCallback(
    (amount: number) => {
      const cfg = CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0];
      return new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: cfg.code,
        maximumFractionDigits: 0,
      }).format(amount);
    },
    [currency]
  );

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = (): CurrencyContextType => {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within a CurrencyProvider');
  return ctx;
};
