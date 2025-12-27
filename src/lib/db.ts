import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface Expense {
  id: string;
  description: string;
  amount: number;
  date: string;
  tags?: string[];
  color?: string;
  createdAt?: string; // ISO timestamp for creation time
  notes?: string; // Optional notes about the expense
}

interface ExpenseDB extends DBSchema {
  expenses: {
    key: string;
    value: Expense;
    indexes: { 'by-date': string };
  };
}

const DB_NAME = 'expense-tracker';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<ExpenseDB> | null = null;

async function getDB(): Promise<IDBPDatabase<ExpenseDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDB<ExpenseDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Create expenses object store if it doesn't exist
      if (!db.objectStoreNames.contains('expenses')) {
        const expenseStore = db.createObjectStore('expenses', { keyPath: 'id' });
        expenseStore.createIndex('by-date', 'date');
      }
    },
  });

  return dbInstance;
}

// Initialize DB with sample data if empty
async function initializeSampleData() {
  const db = await getDB();
  const count = await db.count('expenses');
  
  if (count === 0) {
    const sampleExpenses: Expense[] = [
      {
        id: "1",
        description: "Monthly Rent Payment",
        amount: 2000,
        date: "2024-12-01",
      },
      {
        id: "2",
        description: "Weekly Grocery Shopping",
        amount: 120,
        date: "2024-12-03",
      },
      {
        id: "3",
        description: "Restaurant Dinner",
        amount: 85,
        date: "2024-12-04",
      },
      {
        id: "4",
        description: "Doctor Visit Co-pay",
        amount: 50,
        date: "2024-12-05",
      },
      {
        id: "5",
        description: "Gas Fill-up",
        amount: 65,
        date: "2024-12-06",
      },
      {
        id: "6",
        description: "Electric Bill",
        amount: 150,
        date: "2024-12-02",
      },
      {
        id: "7",
        description: "Grocery Store",
        amount: 95,
        date: "2024-12-06",
      },
      {
        id: "8",
        description: "Coffee Shop",
        amount: 15,
        date: "2024-12-05",
      },
      {
        id: "9",
        description: "Pharmacy",
        amount: 35,
        date: "2024-12-04",
      },
      {
        id: "10",
        description: "Uber Ride",
        amount: 25,
        date: "2024-12-03",
      },
      {
        id: "11",
        description: "Internet Bill",
        amount: 80,
        date: "2024-12-01",
      },
      {
        id: "12",
        description: "Fast Food",
        amount: 22,
        date: "2024-12-06",
      },
    ];

    const tx = db.transaction('expenses', 'readwrite');
    await Promise.all([
      ...sampleExpenses.map(expense => tx.store.add(expense)),
      tx.done,
    ]);
  }
}

// API functions
export const expenseDB = {
  async getAllExpenses(): Promise<Expense[]> {
    const db = await getDB();
    return db.getAll('expenses');
  },

  async getExpenseById(id: string): Promise<Expense | undefined> {
    const db = await getDB();
    return db.get('expenses', id);
  },

  async addExpense(expense: Expense): Promise<void> {
    const db = await getDB();
    await db.add('expenses', expense);
  },

  async updateExpense(expense: Expense): Promise<void> {
    const db = await getDB();
    await db.put('expenses', expense);
  },

  async deleteExpense(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('expenses', id);
  },

  async initialize(): Promise<void> {
    await getDB();
    await initializeSampleData();
  },
};

