import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@voiceexpense/transactions';

export async function getAllTransactions() {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  if (!json) return [];
  const items = JSON.parse(json);
  return items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function addTransaction({ amount, type, category, note, timestamp, accountId }) {
  const items = await getAllTransactions();
  const newItem = {
    id: Date.now().toString(36) + '-' + String(Math.random()).slice(2, 6),
    timestamp: timestamp || new Date().toISOString(),
    amount: Math.abs(Number(amount) || 0),
    type: type || 'expense',
    category: category || 'khac',
    note: note || null,
    accountId: accountId || 'main',
  };
  items.unshift(newItem);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  return newItem;
}

export async function deleteTransaction(id) {
  const items = await getAllTransactions();
  const filtered = items.filter((item) => item.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export async function getTransactionById(id) {
  const items = await getAllTransactions();
  return items.find((item) => item.id === id) || null;
}

export async function updateTransaction(id, updates) {
  const items = await getAllTransactions();
  const idx = items.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...updates };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  return items[idx];
}

export async function getMonthlySummary(year, month) {
  const items = await getAllTransactions();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthItems = items.filter((t) => t.timestamp.startsWith(prefix));

  const totalIncome = monthItems
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthItems
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  // Category breakdown (expense only)
  const categoryTotals = {};
  monthItems
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

  // Daily totals for chart
  const dailyTotals = {};
  monthItems
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const day = t.timestamp.slice(0, 10);
      dailyTotals[day] = (dailyTotals[day] || 0) + t.amount;
    });

  const sortedCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a);

  const sortedDaily = Object.entries(dailyTotals).sort(([a], [b]) => a.localeCompare(b));

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    transactionCount: monthItems.length,
    categoryBreakdown: sortedCategories.map(([cat, amount]) => ({ category: cat, amount })),
    dailyTotals: sortedDaily.map(([date, amount]) => ({ date, amount })),
  };
}

export async function getSummary() {
  const items = await getAllTransactions();
  const totalIncome = items
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = items
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;
  const recentTransactions = items.slice(0, 5);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayExpenses = items.filter(
    (t) => t.type === 'expense' && t.timestamp.startsWith(todayStr)
  );
  const todayTotal = todayExpenses.reduce((sum, t) => sum + t.amount, 0);

  // This month's spending
  const monthPrefix = todayStr.slice(0, 7);
  const thisMonthExpense = items
    .filter((t) => t.type === 'expense' && t.timestamp.startsWith(monthPrefix))
    .reduce((sum, t) => sum + t.amount, 0);

  // Auto-calculate monthly spending limit: 30% of balance, min 2M
  const spendingLimit = Math.max(Math.round(balance * 0.3), 2000000);
  const spendingRemaining = Math.max(spendingLimit - thisMonthExpense, 0);

  // Remaining days in month
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(lastDay - now.getDate(), 1);
  const dailyBudget = Math.round(spendingRemaining / remainingDays);

  return {
    totalIncome,
    totalExpense,
    balance,
    recentTransactions,
    todayTotal,
    todayCount: todayExpenses.length,
    totalTransactions: items.length,
    spendingLimit,
    thisMonthExpense,
    spendingRemaining,
    dailyBudget,
  };
}
