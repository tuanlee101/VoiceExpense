import AsyncStorage from '@react-native-async-storage/async-storage';
import { addTransaction } from './storage';

const RECURRING_KEY = '@voiceexpense/recurring';
const APPLIED_KEY = '@voiceexpense/recurring_applied';

// Template: { id, label, amount, type, category, dayOfMonth (1-28), active: bool }
export async function getRecurringTemplates() {
  const json = await AsyncStorage.getItem(RECURRING_KEY);
  return json ? JSON.parse(json) : [];
}

export async function setRecurringTemplate(template) {
  const all = await getRecurringTemplates();
  const idx = all.findIndex(t => t.id === template.id);
  if (idx >= 0) all[idx] = template;
  else all.push(template);
  await AsyncStorage.setItem(RECURRING_KEY, JSON.stringify(all));
}

export async function deleteRecurringTemplate(id) {
  const all = await getRecurringTemplates();
  await AsyncStorage.setItem(RECURRING_KEY, JSON.stringify(all.filter(t => t.id !== id)));
}

// Apply recurring transactions for current month
// Called on app init
export async function applyRecurringTransactions() {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;

  const applied = await AsyncStorage.getItem(APPLIED_KEY);
  if (applied === monthKey) return; // already applied this month

  const templates = await getRecurringTemplates();
  const active = templates.filter(t => t.active && now.getDate() >= t.dayOfMonth);

  if (active.length === 0) return;

  for (const t of active) {
    await addTransaction({
      amount: t.amount,
      type: t.type,
      category: t.category,
      note: `${t.label} (Định kỳ)`,
    });
  }

  await AsyncStorage.setItem(APPLIED_KEY, monthKey);
  return active.length;
}
