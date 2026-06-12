// Serene Finance Design System — from DESIGN.md
import { lightColors, darkColors } from './colors';
export { ThemeProvider, useAppTheme } from './ThemeContext';
export { lightColors, darkColors };

// Re-export Colors as lightColors alias for backward compat / direct imports
export const Colors = lightColors;

const spacingPx = {
  base: 4, xs: 4, sm: 8, md: 16, lg: 24, xl: 32,
  gutter: 16, marginMobile: 20, marginDesktop: 40,
};

const radiusPx = {
  sm: 4, DEFAULT: 8, md: 12, lg: 16, xl: 24, full: 9999,
};

export const Spacing = Object.freeze(spacingPx);
export const Radius = Object.freeze(radiusPx);

export const Typography = {
  headlineLg: { fontSize: 32, fontWeight: '700', lineHeight: 40, letterSpacing: -0.64 },
  headlineLgMobile: { fontSize: 26, fontWeight: '700', lineHeight: 32, letterSpacing: -0.52 },
  headlineMd: { fontSize: 24, fontWeight: '600', lineHeight: 32 },
  headlineSm: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
  bodyLg: { fontSize: 18, fontWeight: '400', lineHeight: 28 },
  bodyMd: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  labelMd: { fontSize: 14, fontWeight: '500', lineHeight: 20, letterSpacing: 0.14 },
  labelSm: { fontSize: 12, fontWeight: '500', lineHeight: 16 },
};

export function shadowStyle(colors, level = 1) {
  if (level === 2) {
    return {
      shadowColor: colors.shadowBlue,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 6,
    };
  }
  return {
    shadowColor: colors.shadowBlue,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  };
}

export const CATEGORIES = [
  { id: 'an-uong', name: 'Ăn uống', icon: 'restaurant', color: '#F97316', type: 'expense' },
  { id: 'di-lai', name: 'Di lại', icon: 'car', color: '#3B82F6', type: 'expense' },
  { id: 'mua-sam', name: 'Mua sắm', icon: 'bag', color: '#A855F7', type: 'expense' },
  { id: 'giai-tri', name: 'Giải trí', icon: 'tv', color: '#EC4899', type: 'expense' },
  { id: 'hoa-don', name: 'Hóa đơn', icon: 'document-text', color: '#EF4444', type: 'expense' },
  { id: 'suc-khoe', name: 'Sức khỏe', icon: 'heart', color: '#22C55E', type: 'expense' },
  { id: 'giao-duc', name: 'Giáo dục', icon: 'book', color: '#6366F1', type: 'expense' },
  { id: 'luong', name: 'Lương', icon: 'cash', color: '#22C55E', type: 'income' },
  { id: 'khac', name: 'Khác', icon: 'ellipsis-horizontal-circle', color: '#6B7280', type: 'both' },
];

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function getCategoriesByType(type) {
  return CATEGORIES.filter((c) => c.type === type || c.type === 'both');
}

export function formatCurrency(value, showSymbol = true) {
  const num = Math.round(Number(value) || 0);

  if (num >= 1000000000) {
    const ty = (num / 1000000000).toFixed(num % 1000000000 === 0 ? 0 : 1);
    return `${ty} tỷ`;
  }

  if (num >= 1000000) {
    const trieu = (num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1);
    const formatted = trieu.replace('.', ',');
    return `${formatted} triệu`;
  }

  const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return showSymbol ? `${formatted} ₫` : formatted;
}

export function formatDate(dateStr) {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}
