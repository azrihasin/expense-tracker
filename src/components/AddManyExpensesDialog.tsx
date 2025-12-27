import { useState, useEffect } from "react";
import { FileStack, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@pureui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useExpenseStore } from "@/store/expenseStore";
import { useTagStore } from "@/store/tagStore";

interface AddManyExpensesDialogProps {
  iconOnly?: boolean;
}

// JSON structure placeholder
const JSON_PLACEHOLDER = `[
  {
    "description": "Weekly grocery shopping",
    "amount": 125.50,
    "date": "2024-01-15",
    "tags": ["groceries", "weekly", "food"],
    "color": "#3b82f6",
    "notes": "Bought vegetables and fruits"
  },
  {
    "description": "Gas station",
    "amount": 45.00,
    "date": "2024-01-16",
    "tags": ["transport", "gas"],
    "color": "#f87171"
  }
]`;

const generateLLMPrompt = (topTags: string[]): string => {
  const tagsList = topTags.length > 0 
    ? topTags.map(tag => `"${tag}"`).join(", ")
    : "No existing tags yet";

  return `Convert the following financial statement into a JSON array of expense objects. Each expense object must follow this exact format:

Required fields:
- description (string): A brief description of the expense
- amount (number): A positive number representing the expense amount
- date (string): Date in YYYY-MM-DD format (e.g., "2024-01-15")
- tags (array of strings): **IMPORTANT: Please provide tags for each expense.** Use the most relevant tags from our top 10 most used tags: ${tagsList}. If none of these tags fit, create appropriate new tags yourself. Each expense should have at least 1-3 relevant tags.
- color (string): **REQUIRED: Assign a random hex color code for each expense** (e.g., "#3b82f6", "#f87171", "#10b981"). Use different vibrant colors for each expense to make them visually distinct. Format must be a valid hex color code starting with # followed by 6 hexadecimal characters.

Optional fields:
- notes (string): Additional notes about the expense
- createdAt (string): ISO timestamp string

**Tagging Guidelines:**
- Always include a "tags" array for each expense (this is required, not optional)
- Prioritize using tags from the top 10 list when they match the expense
- If the expense doesn't fit any existing tags, create new descriptive tags
- Use lowercase, single-word or hyphenated tags (e.g., "groceries", "gas-station", "utilities")
- Each expense should typically have 1-3 tags

**Color Guidelines:**
- **MANDATORY: Every expense must have a "color" field**
- Assign a random, vibrant hex color for each expense (e.g., "#3b82f6", "#f87171", "#10b981", "#f59e0b", "#8b5cf6")
- Use different colors for different expenses to create visual variety
- Color format: "#" followed by exactly 6 hexadecimal characters (0-9, a-f, A-F)

Return only valid JSON array format. Example:
[
  {
    "description": "Weekly grocery shopping",
    "amount": 125.50,
    "date": "2024-01-15",
    "tags": ["groceries", "weekly", "food"],
    "color": "#3b82f6",
    "notes": "Bought vegetables and fruits"
  },
  {
    "description": "Gas station",
    "amount": 45.00,
    "date": "2024-01-16",
    "tags": ["transport", "gas"],
    "color": "#f87171"
  }
]

Now convert this financial statement:`;
};

export function AddManyExpensesDialog({ iconOnly = false }: AddManyExpensesDialogProps) {
  const [open, setOpen] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  const addExpense = useExpenseStore((state) => state.addExpense);
  const { tags, loadTags } = useTagStore();

  // Load tags when dialog opens
  useEffect(() => {
    if (open) {
      loadTags();
    }
  }, [open, loadTags]);

  // Get top 10 tags
  const topTags = tags.slice(0, 10).map(tag => tag.name);
  const llmPrompt = generateLLMPrompt(topTags);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(llmPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const validateAndParseExpenses = (jsonString: string): Array<Omit<import("@/lib/db").Expense, "id">> => {
    let parsed: any;
    
    try {
      parsed = JSON.parse(jsonString);
    } catch (e) {
      throw new Error("Invalid JSON format. Please check your JSON syntax.");
    }

    if (!Array.isArray(parsed)) {
      throw new Error("JSON must be an array of expense objects.");
    }

    if (parsed.length === 0) {
      throw new Error("Array cannot be empty. Please provide at least one expense.");
    }

    const expenses: Array<Omit<import("@/lib/db").Expense, "id">> = [];
    const errors: string[] = [];

    parsed.forEach((expense, index) => {
      const itemErrors: string[] = [];

      // Required fields
      if (!expense.description || typeof expense.description !== "string") {
        itemErrors.push(`Item ${index + 1}: "description" is required and must be a string`);
      }

      if (typeof expense.amount !== "number" || expense.amount <= 0) {
        itemErrors.push(`Item ${index + 1}: "amount" is required and must be a positive number`);
      }

      if (!expense.date || typeof expense.date !== "string") {
        itemErrors.push(`Item ${index + 1}: "date" is required and must be a string in YYYY-MM-DD format`);
      } else {
        // Validate date format
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(expense.date)) {
          itemErrors.push(`Item ${index + 1}: "date" must be in YYYY-MM-DD format`);
        }
      }

      // Required fields validation
      if (!expense.tags || !Array.isArray(expense.tags) || expense.tags.length === 0) {
        itemErrors.push(`Item ${index + 1}: "tags" is required and must be a non-empty array of strings`);
      }

      if (expense.tags && Array.isArray(expense.tags)) {
        const invalidTags = expense.tags.some((tag: any) => typeof tag !== "string");
        if (invalidTags) {
          itemErrors.push(`Item ${index + 1}: all "tags" must be strings`);
        }
      }

      if (!expense.color || typeof expense.color !== "string") {
        itemErrors.push(`Item ${index + 1}: "color" is required and must be a string (hex color code)`);
      } else {
        // Validate hex color format
        const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
        if (!hexColorRegex.test(expense.color)) {
          itemErrors.push(`Item ${index + 1}: "color" must be a valid hex color code (e.g., "#3b82f6")`);
        }
      }

      if (expense.notes !== undefined && typeof expense.notes !== "string") {
        itemErrors.push(`Item ${index + 1}: "notes" must be a string`);
      }

      if (expense.createdAt !== undefined && typeof expense.createdAt !== "string") {
        itemErrors.push(`Item ${index + 1}: "createdAt" must be a string (ISO timestamp)`);
      }

      if (itemErrors.length > 0) {
        errors.push(...itemErrors);
        return; // Skip this expense
      }

      // Build the expense object
      const expenseData: Omit<import("@/lib/db").Expense, "id"> = {
        description: expense.description,
        amount: expense.amount,
        date: expense.date,
        tags: expense.tags,
        color: expense.color,
        ...(expense.notes && { notes: expense.notes }),
        ...(expense.createdAt && { createdAt: expense.createdAt }),
      };

      expenses.push(expenseData);
    });

    if (errors.length > 0) {
      throw new Error(`Validation errors:\n${errors.join("\n")}`);
    }

    if (expenses.length === 0) {
      throw new Error("No valid expenses found after validation.");
    }

    return expenses;
  };

  const handleAddExpenses = async () => {
    if (!jsonText.trim()) {
      setError("Please paste JSON data in the text area.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const expenses = validateAndParseExpenses(jsonText);

      // Add all expenses
      for (const expense of expenses) {
        await addExpense(expense);
      }

      console.log(`Successfully added ${expenses.length} expense(s)`);
      setOpen(false);
      setJsonText("");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to add expenses. Please check your JSON format.";
      setError(errorMessage);
      console.error("Failed to add expenses:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setOpen(false);
    setJsonText("");
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {iconOnly ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer border-transparent">
                <FileStack className="h-5 w-5" />
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Add Many Expenses</p>
          </TooltipContent>
        </Tooltip>
      ) : (
        <DialogTrigger asChild>
          <Button className="bg-slate-700 hover:bg-slate-800 text-white cursor-pointer border-transparent">
            <FileStack className="mr-2 h-4 w-4" />
            Add Many Expenses
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] p-0 flex flex-col">
        <DialogHeader className="px-8 pt-8 flex-shrink-0">
          <DialogTitle>Add Many Expenses</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col px-8 py-4 overflow-y-auto flex-1">
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-900">Copy this prompt for your LLM:</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyPrompt}
                className="h-8 text-xs"
              >
                {copied ? (
                  <>
                    <Check className="mr-1 h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-1 h-3 w-3" />
                    Copy Prompt
                  </>
                )}
              </Button>
            </div>
            <div className="bg-white p-3 rounded border border-blue-100">
              <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono overflow-x-auto">
                {llmPrompt}
              </pre>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Paste this prompt along with your financial statement into your chosen LLM to convert it to the required JSON format.
            </p>
          </div>

          <div className="mb-4">
            <label className="text-sm font-medium mb-2 block text-gray-900">
              Paste JSON Array of Expenses
            </label>
            <Textarea
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setError(null);
              }}
              placeholder={JSON_PLACEHOLDER}
              className="min-h-[400px] font-mono text-xs"
            />
            {error && (
              <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-800 whitespace-pre-wrap">{error}</p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="px-8 pb-8 flex-shrink-0">
          <Button
            type="button"
            onClick={handleAddExpenses}
            disabled={isSubmitting || !jsonText.trim()}
            className="bg-slate-700 hover:bg-slate-800 text-white cursor-pointer border-transparent"
          >
            {isSubmitting ? "Adding..." : "Add Expenses"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="cursor-pointer border-transparent"
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
