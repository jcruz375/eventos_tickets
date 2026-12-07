export interface IColorTokens {
  brandPrimary: string;
  brandPrimaryHover: string;
  brandSecondary: string;
  surfaceBackground: string;
  surfaceCard: string;
  surfaceMuted: string;
  borderDefault: string;
  textPrimary: string;
  textSecondary: string;
  textInverse: string;
  feedbackSuccess: string;
  feedbackWarning: string;
  feedbackDanger: string;
  feedbackInfo: string;
  seatAvailable: string;
  seatReserved: string;
  seatSelected: string;
  seatSold: string;
  seatBlocked: string;
}

export interface ISpacingTokens {
  1: string;
  2: string;
  3: string;
  4: string;
  5: string;
  6: string;
  8: string;
  10: string;
  12: string;
}

export interface IRadiiTokens {
  sm: string;
  md: string;
  lg: string;
  full: string;
}

export interface ITypographyTokens {
  fontFamilySans: string;
  fontSizeXs: string;
  fontSizeSm: string;
  fontSizeMd: string;
  fontSizeLg: string;
  fontSizeXl: string;
  fontSize2xl: string;
  fontWeightRegular: string;
  fontWeightMedium: string;
  fontWeightSemibold: string;
  fontWeightBold: string;
}

export interface IDesignTokens {
  colors: IColorTokens;
  spacing: ISpacingTokens;
  radii: IRadiiTokens;
  typography: ITypographyTokens;
}

export const tokens: IDesignTokens = {
  colors: {
    brandPrimary: '#2563eb',
    brandPrimaryHover: '#1d4ed8',
    brandSecondary: '#0f172a',
    surfaceBackground: '#f8fafc',
    surfaceCard: '#ffffff',
    surfaceMuted: '#e2e8f0',
    borderDefault: '#cbd5e1',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textInverse: '#ffffff',
    feedbackSuccess: '#16a34a',
    feedbackWarning: '#eab308',
    feedbackDanger: '#dc2626',
    feedbackInfo: '#0284c7',
    seatAvailable: '#22c55e',
    seatReserved: '#f59e0b',
    seatSelected: '#2563eb',
    seatSold: '#94a3b8',
    seatBlocked: '#475569',
  },
  spacing: {
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px',
    8: '32px',
    10: '40px',
    12: '48px',
  },
  radii: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    full: '9999px',
  },
  typography: {
    fontFamilySans:
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSizeXs: '12px',
    fontSizeSm: '14px',
    fontSizeMd: '16px',
    fontSizeLg: '18px',
    fontSizeXl: '24px',
    fontSize2xl: '32px',
    fontWeightRegular: '400',
    fontWeightMedium: '500',
    fontWeightSemibold: '600',
    fontWeightBold: '700',
  },
};
