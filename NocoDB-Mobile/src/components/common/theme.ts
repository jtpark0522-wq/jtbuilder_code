// Airtable-inspired design system

export const colors = {
  // Brand
  primary: '#2D7FF9',
  primaryDark: '#1B6CE8',
  primaryLight: '#EBF3FF',

  // Neutrals
  background: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceVariant: '#F9FAFB',
  surfaceElevated: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  divider: '#E5E7EB',

  // Text
  text: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textDisabled: '#D1D5DB',
  textPlaceholder: '#D1D5DB',
  textOnPrimary: '#FFFFFF',
  textInverse: '#FFFFFF',

  // Header / Nav
  headerBg: '#FFFFFF',
  sidebarBg: '#F9FAFB',
  tabBarBg: '#FFFFFF',

  // Status
  success: '#059669',
  successLight: '#D1FAE5',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  danger: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#2563EB',
  infoLight: '#DBEAFE',
  secondary: '#10B981',
  borderFocus: '#2D7FF9',

  // Field type accent colors
  fieldText: '#6366F1',
  fieldNumber: '#F59E0B',
  fieldDate: '#10B981',
  fieldSelect: '#8B5CF6',
  fieldCheckbox: '#3B82F6',
  fieldAttachment: '#EC4899',
  fieldFormula: '#EF4444',
  fieldLink: '#06B6D4',
  fieldRating: '#F97316',

  // View type accent colors
  viewGrid: '#166534',
  viewKanban: '#7C3AED',
  viewGallery: '#9333EA',
  viewForm: '#2563EB',
  viewCalendar: '#DC2626',
  viewTimeline: '#0891B2',
  viewList: '#4B5563',

  // Kanban
  kanbanBg: '#F3F4F6',
  kanbanColumn: '#FFFFFF',
  kanbanCard: '#FFFFFF',

  // Row highlight colors
  rowRed: '#FEE2E2',
  rowOrange: '#FEF3C7',
  rowYellow: '#FEF9C3',
  rowGreen: '#DCFCE7',
  rowBlue: '#DBEAFE',
  rowPurple: '#EDE9FE',
  rowPink: '#FCE7F3',
  rowGray: '#F3F4F6',

  // Overlay
  overlay: 'rgba(0,0,0,0.5)',
  overlayLight: 'rgba(0,0,0,0.2)',

  dark: {
    surface: '#1F2937',
    surfaceVariant: '#111827',
    background: '#0F172A',
    border: '#374151',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
  },
};

export const OPTION_COLORS = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E',
  '#14B8A6', '#3B82F6', '#6366F1', '#A855F7',
  '#EC4899', '#6B7280', '#78716C', '#10B981',
];

export const BASE_COLORS = [
  '#6366F1', '#8B5CF6', '#EC4899', '#EF4444',
  '#F97316', '#EAB308', '#22C55E', '#14B8A6',
  '#3B82F6', '#0EA5E9', '#6B7280', '#1F2937',
];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
};

export const radius = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  full: 9999,
  round: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 18, fontWeight: '600' as const, color: colors.text },
  h4: { fontSize: 15, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 14, fontWeight: '400' as const, color: colors.text },
  small: { fontSize: 12, fontWeight: '400' as const, color: colors.textSecondary },
  caption: { fontSize: 11, fontWeight: '400' as const, color: colors.textSecondary },

  xs: 11,
  sm: 12,
  base: 14,
  md: 15,
  lg: 16,
  xl: 18,
  '2xl': 20,
  '3xl': 24,
  '4xl': 28,

  thin: '100' as const,
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

export const shadow = {
  none: {},
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
};

export const touchTarget = 44;
