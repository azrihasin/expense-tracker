import { create } from 'zustand';
import { expenseDB, type Expense } from '@/lib/db';

interface ExpenseStore {
  expenses: Expense[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadExpenses: () => Promise<void>;
  addExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
  updateExpense: (expense: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
}

export const useExpenseStore = create<ExpenseStore>((set, get) => ({
  expenses: [],
  isLoading: false,
  error: null,

  loadExpenses: async () => {
    set({ isLoading: true, error: null });
    try {
      await expenseDB.initialize();
      const expenses = await expenseDB.getAllExpenses();
      set({ expenses, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load expenses',
        isLoading: false 
      });
    }
  },

  addExpense: async (expenseData) => {
    set({ isLoading: true, error: null });
    try {
      const newExpense: Expense = {
        ...expenseData,
        id: crypto.randomUUID(), // Generate unique ID
      };
      await expenseDB.addExpense(newExpense);
      set({ 
        expenses: [...get().expenses, newExpense],
        isLoading: false 
      });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add expense',
        isLoading: false 
      });
      throw error;
    }
  },

  updateExpense: async (expense) => {
    set({ isLoading: true, error: null });
    try {
      await expenseDB.updateExpense(expense);
      set({ 
        expenses: get().expenses.map(e => e.id === expense.id ? expense : e),
        isLoading: false 
      });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update expense',
        isLoading: false 
      });
      throw error;
    }
  },

  deleteExpense: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await expenseDB.deleteExpense(id);
      set({ 
        expenses: get().expenses.filter(e => e.id !== id),
        isLoading: false 
      });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete expense',
        isLoading: false 
      });
      throw error;
    }
  },
}));

