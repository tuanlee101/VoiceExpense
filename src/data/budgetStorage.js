import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAllTransactions } from './storage';

const BUDGET_KEY = '@voiceexpense/budgets';
// Each budget: { category: string (id), amount: number (limit in VND), month: string ('YYYY-MM') }

export async function getBudgets(year, month) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const json = await AsyncStorage.getItem(BUDGET_KEY);
  if (!json) return [];
  const all = JSON.parse(json);
  return all.filter(b => b.month === prefix);
}

export async function setBudget(category, amount, year, month) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const json = await AsyncStorage.getItem(BUDGET_KEY);
  const all = json ? JSON.parse(json) : [];
  const existing = all.findIndex(b => b.category === category && b.month === prefix);
  if (existing >= 0) {
    if (amount <= 0) {
      all.splice(existing, 1); // remove if amount is 0
    } else {
      all[existing].amount = amount;
    }
  } else if (amount > 0) {
    all.push({ category, month: prefix, amount });
  }
  await AsyncStorage.setItem(BUDGET_KEY, JSON.stringify(all));
}

export async function getBudgetSummary(year, month) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const budgets = await getBudgets(year, month);
  
  // Get actual spending per category for this month
  const items = await getAllTransactions();
  const monthItems = items.filter(t => t.timestamp.startsWith(prefix) && t.type === 'expense');
  
  const spending = {};
  monthItems.forEach(t => {
    spending[t.category] = (spending[t.category] || 0) + t.amount;
  });
  
  const results = budgets.map(b => ({
    category: b.category,
    limit: b.amount,
    spent: spending[b.category] || 0,
    remaining: b.amount - (spending[b.category] || 0),
    percent: b.amount > 0 ? Math.min((spending[b.category] || 0) / b.amount, 1) : 0,
  }));
  
  // Sort by percent descending (most over budget first)
  results.sort((a, b) => b.percent - a.percent);
  
  return results;
}
