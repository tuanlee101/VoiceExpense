import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCOUNTS_KEY = '@voiceexpense/accounts';
const DEFAULT_ACCOUNT_KEY = '@voiceexpense/default_account';

export const DEFAULT_ACCOUNT = {
  id: 'main',
  name: 'Tiền mặt',
  icon: 'wallet',
  color: '#004ac6',
  initialBalance: 0,
};

const SEEDED_KEY = '@voiceexpense/accounts_seeded';

export async function initAccounts() {
  const seeded = await AsyncStorage.getItem(SEEDED_KEY);
  if (seeded) return;
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify([DEFAULT_ACCOUNT]));
  await AsyncStorage.setItem(DEFAULT_ACCOUNT_KEY, 'main');
  await AsyncStorage.setItem(SEEDED_KEY, 'true');
}

export async function getAccounts() {
  const json = await AsyncStorage.getItem(ACCOUNTS_KEY);
  return json ? JSON.parse(json) : [DEFAULT_ACCOUNT];
}

export async function getAccount(id) {
  const all = await getAccounts();
  return all.find((a) => a.id === id) || null;
}

export async function addAccount({ name, icon, color, initialBalance = 0 }) {
  const all = await getAccounts();
  const newAcc = {
    id: 'acc-' + Date.now().toString(36) + '-' + String(Math.random()).slice(2, 6),
    name,
    icon: icon || 'wallet',
    color: color || '#6B7280',
    initialBalance: Math.round(Number(initialBalance) || 0),
  };
  all.push(newAcc);
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
  return newAcc;
}

export async function updateAccount(id, updates) {
  const all = await getAccounts();
  const idx = all.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...updates };
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
  return all[idx];
}

export async function deleteAccount(id) {
  if (id === 'main') return false; // cannot delete default
  const all = await getAccounts();
  const filtered = all.filter((a) => a.id !== id);
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(filtered));

  // If deleted account was active, switch to main
  const active = await getActiveAccountId();
  if (active === id) {
    await setActiveAccountId('main');
  }
  return true;
}

export async function getActiveAccountId() {
  return (await AsyncStorage.getItem(DEFAULT_ACCOUNT_KEY)) || 'main';
}

export async function setActiveAccountId(id) {
  await AsyncStorage.setItem(DEFAULT_ACCOUNT_KEY, id);
}

export async function getAccountBalance(accountId, transactions) {
  const account = await getAccount(accountId);
  if (!account) return 0;
  const txns = transactions.filter((t) => (t.accountId || 'main') === accountId);
  const income = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return account.initialBalance + income - expense;
}

// Icon & color options (reuse from categoryStorage)
export const ACCOUNT_ICONS = [
  'wallet', 'cash', 'card', 'bank', 'savings', 'piggy-bank',
  'trending-up', 'business', 'home', 'airplane',
];

export const ACCOUNT_COLORS = [
  '#004ac6', '#006c49', '#784b00', '#ba1a1a', '#7C3AED',
  '#EC4899', '#F97316', '#14B8A6', '#6366F1', '#EAB308',
];
