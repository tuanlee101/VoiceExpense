import AsyncStorage from '@react-native-async-storage/async-storage';

const CAT_KEY = '@voiceexpense/custom_categories';

// Custom category: { id: string, name: string, icon: string, color: string }
const ICON_OPTIONS = [
  'restaurant', 'car', 'bag', 'tv', 'document-text', 'heart',
  'book', 'cash', 'ellipsis-horizontal-circle', 'fitness',
  'airplane', 'home', 'medkit', 'school', 'cafe', 'beer',
  'gift', 'shirt', 'water', 'laptop',
];

const COLOR_OPTIONS = [
  '#F97316', '#3B82F6', '#A855F7', '#EC4899', '#EF4444',
  '#22C55E', '#6366F1', '#6B7280', '#14B8A6', '#EAB308',
  '#84CC16', '#D946EF', '#0EA5E9', '#F43F5E', '#8B5CF6',
];

export { ICON_OPTIONS, COLOR_OPTIONS };

export async function getCustomCategories() {
  const json = await AsyncStorage.getItem(CAT_KEY);
  return json ? JSON.parse(json) : [];
}

export async function addCustomCategory({ name, icon, color, type }) {
  const all = await getCustomCategories();
  const newCat = {
    id: 'custom-' + Date.now().toString(36) + '-' + String(Math.random()).slice(2, 6),
    name,
    icon: icon || 'ellipsis-horizontal-circle',
    color: color || '#6B7280',
    type: type || 'expense',
  };
  all.push(newCat);
  await AsyncStorage.setItem(CAT_KEY, JSON.stringify(all));
  return newCat;
}

export async function updateCustomCategory(id, updates) {
  const all = await getCustomCategories();
  const idx = all.findIndex(c => c.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...updates };
  await AsyncStorage.setItem(CAT_KEY, JSON.stringify(all));
  return all[idx];
}

export async function deleteCustomCategory(id) {
  const all = await getCustomCategories();
  await AsyncStorage.setItem(CAT_KEY, JSON.stringify(all.filter(c => c.id !== id)));
}

export async function getMergedCategories() {
  const custom = await getCustomCategories();
  const defaults = [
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
  return [...defaults, ...custom];
}
