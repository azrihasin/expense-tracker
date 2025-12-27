import { create } from 'zustand';
import { expenseDB } from '@/lib/db';
import { useExpenseStore } from './expenseStore';

export interface Tag {
  name: string;
  count: number; // Number of expenses with this tag
  color?: string; // Optional color for the tag
}

// Helper function to normalize tag for comparison (case-insensitive)
// This preserves emoji and special characters but allows case-insensitive matching
function normalizeTagForComparison(tag: string): string {
  return tag.trim().toLowerCase();
}

// Default tags with emojis
const DEFAULT_TAGS = [
  '🏠 Housing',
  '🛒 Groceries',
  '🍕 Foods',
  '🏥 Health',
  '🚗 Transport',
  '💡 Utilities',
];

// Helper function to check if default tags have been initialized
function areDefaultTagsInitialized(): boolean {
  try {
    return localStorage.getItem('default_tags_initialized') === 'true';
  } catch {
    return false;
  }
}

// Helper function to mark default tags as initialized
function markDefaultTagsInitialized(): void {
  try {
    localStorage.setItem('default_tags_initialized', 'true');
  } catch (error) {
    console.error('Failed to mark default tags as initialized:', error);
  }
}

interface TagStore {
  tags: Tag[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadTags: () => Promise<void>;
  addTagToExpense: (expenseId: string, tagName: string) => Promise<void>;
  removeTagFromExpense: (expenseId: string, tagName: string) => Promise<void>;
  addTagsToExpense: (expenseId: string, tagNames: string[]) => Promise<void>;
  removeTagsFromExpense: (expenseId: string, tagNames: string[]) => Promise<void>;
  deleteTag: (tagName: string) => Promise<void>; // Remove tag from all expenses
  renameTag: (oldName: string, newName: string) => Promise<void>;
  setTagColor: (tagName: string, color: string) => void; // Set color for a tag
  getTagColor: (tagName: string) => string | undefined; // Get color for a tag
  getTagsByExpenseId: (expenseId: string) => string[];
  getExpensesByTag: (tagName: string) => string[]; // Returns expense IDs
}

export const useTagStore = create<TagStore>((set, get) => ({
  tags: [],
  isLoading: false,
  error: null,

  loadTags: async () => {
    set({ isLoading: true, error: null });
    try {
      // Initialize default tags if not already done
      if (!areDefaultTagsInitialized()) {
        await initializeDefaultTags();
        markDefaultTagsInitialized();
      }

      const expenses = await expenseDB.getAllExpenses();
      
      // Build tag count map using normalized keys for comparison
      // But preserve the original tag text (first occurrence)
      const tagCountMap = new Map<string, { count: number; originalName: string }>();
      
      expenses.forEach(expense => {
        if (expense.tags && expense.tags.length > 0) {
          expense.tags.forEach(tag => {
            const trimmedTag = tag.trim();
            if (trimmedTag) {
              const normalizedKey = normalizeTagForComparison(trimmedTag);
              const existing = tagCountMap.get(normalizedKey);
              if (existing) {
                existing.count += 1;
              } else {
                tagCountMap.set(normalizedKey, { count: 1, originalName: trimmedTag });
              }
            }
          });
        }
      });
      
      // Ensure default tags appear in the list even if they have 0 count
      DEFAULT_TAGS.forEach(defaultTag => {
        const normalizedKey = normalizeTagForComparison(defaultTag);
        if (!tagCountMap.has(normalizedKey)) {
          tagCountMap.set(normalizedKey, { count: 0, originalName: defaultTag });
        }
      });
      
      // Load tag colors from localStorage
      const tagColors = getTagColors();
      
      // Convert to Tag array and sort by count (descending) then name
      const tags: Tag[] = Array.from(tagCountMap.entries())
        .map(([normalizedKey, { count, originalName }]) => ({ 
          name: originalName, // Use original name to preserve emoji and casing
          count,
          color: tagColors[normalizedKey] // Use normalized key for color lookup
        }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      
      set({ tags, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load tags',
        isLoading: false 
      });
    }
  },

  addTagToExpense: async (expenseId: string, tagName: string) => {
    set({ isLoading: true, error: null });
    try {
      const trimmedTag = tagName.trim();
      if (!trimmedTag) {
        throw new Error('Tag name cannot be empty');
      }

      const expense = await expenseDB.getExpenseById(expenseId);
      if (!expense) {
        throw new Error('Expense not found');
      }

      // Check if tag already exists on this expense (case-insensitive comparison)
      const currentTags = expense.tags || [];
      const normalizedNewTag = normalizeTagForComparison(trimmedTag);
      if (currentTags.some(t => normalizeTagForComparison(t) === normalizedNewTag)) {
        set({ isLoading: false });
        return; // Tag already exists
      }

      // Add the tag with original text (preserving emoji and casing)
      const updatedExpense = {
        ...expense,
        tags: [...currentTags, trimmedTag],
      };

      await expenseDB.updateExpense(updatedExpense);
      
      // Update expense store
      useExpenseStore.getState().updateExpense(updatedExpense);
      
      // Reload tags to update counts
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add tag',
        isLoading: false 
      });
      throw error;
    }
  },

  removeTagFromExpense: async (expenseId: string, tagName: string) => {
    set({ isLoading: true, error: null });
    try {
      const normalizedTag = normalizeTagForComparison(tagName.trim());
      const expense = await expenseDB.getExpenseById(expenseId);
      
      if (!expense) {
        throw new Error('Expense not found');
      }

      const currentTags = expense.tags || [];
      const updatedTags = currentTags.filter(t => normalizeTagForComparison(t) !== normalizedTag);

      const updatedExpense = {
        ...expense,
        tags: updatedTags,
      };

      await expenseDB.updateExpense(updatedExpense);
      
      // Update expense store
      useExpenseStore.getState().updateExpense(updatedExpense);
      
      // Reload tags to update counts
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to remove tag',
        isLoading: false 
      });
      throw error;
    }
  },

  addTagsToExpense: async (expenseId: string, tagNames: string[]) => {
    set({ isLoading: true, error: null });
    try {
      const trimmedTags = tagNames
        .map(t => t.trim())
        .filter(t => t.length > 0);

      if (trimmedTags.length === 0) {
        set({ isLoading: false });
        return;
      }

      const expense = await expenseDB.getExpenseById(expenseId);
      if (!expense) {
        throw new Error('Expense not found');
      }

      const currentTags = expense.tags || [];
      const currentTagsNormalized = currentTags.map(t => normalizeTagForComparison(t));
      
      // Only add tags that don't already exist (case-insensitive comparison)
      // Preserve original text of new tags
      const newTags = trimmedTags.filter(t => !currentTagsNormalized.includes(normalizeTagForComparison(t)));
      
      if (newTags.length === 0) {
        set({ isLoading: false });
        return; // No new tags to add
      }

      const updatedExpense = {
        ...expense,
        tags: [...currentTags, ...newTags],
      };

      await expenseDB.updateExpense(updatedExpense);
      
      // Update expense store
      useExpenseStore.getState().updateExpense(updatedExpense);
      
      // Reload tags to update counts
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add tags',
        isLoading: false 
      });
      throw error;
    }
  },

  removeTagsFromExpense: async (expenseId: string, tagNames: string[]) => {
    set({ isLoading: true, error: null });
    try {
      const normalizedTags = tagNames.map(t => normalizeTagForComparison(t.trim()));
      const expense = await expenseDB.getExpenseById(expenseId);
      
      if (!expense) {
        throw new Error('Expense not found');
      }

      const currentTags = expense.tags || [];
      const updatedTags = currentTags.filter(
        t => !normalizedTags.includes(normalizeTagForComparison(t))
      );

      const updatedExpense = {
        ...expense,
        tags: updatedTags,
      };

      await expenseDB.updateExpense(updatedExpense);
      
      // Update expense store
      useExpenseStore.getState().updateExpense(updatedExpense);
      
      // Reload tags to update counts
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to remove tags',
        isLoading: false 
      });
      throw error;
    }
  },

  deleteTag: async (tagName: string) => {
    set({ isLoading: true, error: null });
    try {
      const normalizedTag = normalizeTagForComparison(tagName.trim());
      const expenses = await expenseDB.getAllExpenses();
      
      // Remove tag from all expenses that have it (case-insensitive)
      const updatePromises = expenses
        .filter(expense => expense.tags && expense.tags.length > 0)
        .map(async (expense) => {
          const updatedTags = (expense.tags || []).filter(
            t => normalizeTagForComparison(t) !== normalizedTag
          );
          
          if (updatedTags.length !== expense.tags?.length) {
            const updatedExpense = { ...expense, tags: updatedTags };
            await expenseDB.updateExpense(updatedExpense);
            useExpenseStore.getState().updateExpense(updatedExpense);
          }
        });

      await Promise.all(updatePromises);
      
      // Reload tags
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete tag',
        isLoading: false 
      });
      throw error;
    }
  },

  renameTag: async (oldName: string, newName: string) => {
    set({ isLoading: true, error: null });
    try {
      const trimmedNewName = newName.trim();
      const normalizedOldTag = normalizeTagForComparison(oldName.trim());
      const normalizedNewTag = normalizeTagForComparison(trimmedNewName);

      if (!trimmedNewName) {
        throw new Error('New tag name cannot be empty');
      }

      if (normalizedOldTag === normalizedNewTag) {
        set({ isLoading: false });
        return; // No change needed
      }

      const expenses = await expenseDB.getAllExpenses();
      
      // Update tag in all expenses that have it (case-insensitive match)
      // Use the new name with original text (preserving emoji and casing)
      const updatePromises = expenses
        .filter(expense => 
          expense.tags && 
          expense.tags.some(t => normalizeTagForComparison(t) === normalizedOldTag)
        )
        .map(async (expense) => {
          const updatedTags = (expense.tags || []).map(t => 
            normalizeTagForComparison(t) === normalizedOldTag ? trimmedNewName : t
          );
          
          const updatedExpense = { ...expense, tags: updatedTags };
          await expenseDB.updateExpense(updatedExpense);
          useExpenseStore.getState().updateExpense(updatedExpense);
        });

      await Promise.all(updatePromises);
      
      // Reload tags
      await get().loadTags();
      
      set({ isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to rename tag',
        isLoading: false 
      });
      throw error;
    }
  },

  getTagsByExpenseId: (expenseId: string) => {
    const expenses = useExpenseStore.getState().expenses;
    const expense = expenses.find(e => e.id === expenseId);
    return expense?.tags || [];
  },

  getExpensesByTag: (tagName: string) => {
    const normalizedTag = normalizeTagForComparison(tagName.trim());
    const expenses = useExpenseStore.getState().expenses;
    
    return expenses
      .filter(expense => 
        expense.tags && 
        expense.tags.some(t => normalizeTagForComparison(t) === normalizedTag)
      )
      .map(expense => expense.id);
  },

  setTagColor: (tagName: string, color: string) => {
    const normalizedTag = normalizeTagForComparison(tagName.trim());
    const tagColors = getTagColors();
    tagColors[normalizedTag] = color;
    saveTagColors(tagColors);
    
    // Update the tag in the store (case-insensitive match)
    const currentTags = get().tags;
    const updatedTags = currentTags.map(tag => 
      normalizeTagForComparison(tag.name) === normalizedTag 
        ? { ...tag, color }
        : tag
    );
    set({ tags: updatedTags });
  },

  getTagColor: (tagName: string) => {
    const normalizedTag = normalizeTagForComparison(tagName.trim());
    const tagColors = getTagColors();
    return tagColors[normalizedTag];
  },
}));

// Helper function to initialize default tags
// This adds default tags to all expenses that don't have any tags yet
async function initializeDefaultTags(): Promise<void> {
  try {
    const expenses = await expenseDB.getAllExpenses();
    
    // For now, we just ensure default tags exist in the system
    // They will appear in the tag list with 0 count until used
    // This is a no-op function that can be extended if needed
    // The default tags will be shown in loadTags() even with 0 count
  } catch (error) {
    console.error('Failed to initialize default tags:', error);
  }
}

// Helper functions for tag color storage
function getTagColors(): Record<string, string> {
  try {
    const stored = localStorage.getItem('tag_colors');
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function saveTagColors(colors: Record<string, string>): void {
  try {
    localStorage.setItem('tag_colors', JSON.stringify(colors));
  } catch (error) {
    console.error('Failed to save tag colors:', error);
  }
}

