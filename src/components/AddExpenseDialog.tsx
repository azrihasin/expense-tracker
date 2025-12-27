import { useState, useEffect } from "react";
import { Plus, Tag } from "lucide-react";
import { format } from "date-fns";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@pureui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  ColorPicker,
  ColorPickerAlphaSlider,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerFormatSelect,
  ColorPickerHueSlider,
  ColorPickerInput,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";
import { parseColor } from "@react-stately/color";
import { useExpenseStore } from "@/store/expenseStore";
import { useTagStore } from "@/store/tagStore";
import type { Expense } from "@/lib/db";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";

type Tag = {
  id: string;
  text: string;
};

interface AddExpenseDialogProps {
  iconOnly?: boolean;
  expense?: Expense | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

// Helper function to check if a string starts with an emoji
const startsWithEmoji = (text: string): boolean => {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  
  // Get the first character (handling surrogate pairs for emoji)
  const firstChar = trimmed[0];
  const codePoint = firstChar.codePointAt(0);
  
  if (!codePoint) return false;
  
  // Check if the first character is in common emoji Unicode ranges
  return (
    (codePoint >= 0x1F300 && codePoint <= 0x1F9FF) || // Miscellaneous Symbols and Pictographs
    (codePoint >= 0x2600 && codePoint <= 0x26FF) ||   // Miscellaneous Symbols
    (codePoint >= 0x2700 && codePoint <= 0x27BF) ||   // Dingbats
    (codePoint >= 0x1F1E0 && codePoint <= 0x1F1FF) || // Regional Indicator Symbols (flags)
    (codePoint >= 0x1F600 && codePoint <= 0x1F64F) || // Emoticons
    (codePoint >= 0x1F680 && codePoint <= 0x1F6FF) || // Transport and Map Symbols
    (codePoint >= 0x1F900 && codePoint <= 0x1F9FF) || // Supplemental Symbols and Pictographs
    (codePoint >= 0x1FA00 && codePoint <= 0x1FA6F) || // Chess Symbols
    (codePoint >= 0x1FA70 && codePoint <= 0x1FAFF) || // Symbols and Pictographs Extended-A
    (codePoint >= 0x2190 && codePoint <= 0x21FF) ||   // Arrows
    (codePoint >= 0x2300 && codePoint <= 0x23FF) ||   // Miscellaneous Technical
    (codePoint >= 0x2B50 && codePoint <= 0x2B55) ||  // Miscellaneous Symbols and Arrows
    (codePoint >= 0x3030 && codePoint <= 0x303F)      // CJK Symbols and Punctuation
  );
};


// Generate a random vibrant color
const generateRandomColor = () => {
  const hue = Math.floor(Math.random() * 360);
  const saturation = Math.floor(Math.random() * 30) + 60; // 60-90%
  const lightness = Math.floor(Math.random() * 20) + 50; // 50-70%
  
  // Convert HSL to HEX
  const h = hue / 360;
  const s = saturation / 100;
  const l = lightness / 100;
  
  const hslToRgb = (h: number, s: number, l: number) => {
    let r, g, b;
    
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };
      
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }
    
    const toHex = (x: number) => {
      const hex = Math.round(x * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };
  
  return hslToRgb(h, s, l);
};

export function AddExpenseDialog({ iconOnly = false, expense, open: controlledOpen, onOpenChange }: AddExpenseDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedColor, setSelectedColor] = useState(generateRandomColor());
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  
  const addExpense = useExpenseStore((state) => state.addExpense);
  const updateExpense = useExpenseStore((state) => state.updateExpense);
  const { tags: availableTags, loadTags, getTagColor } = useTagStore();

  const isEditMode = !!expense;

  // Load tags and populate form when dialog opens
  useEffect(() => {
    if (open) {
      loadTags();
      
      if (expense) {
        // Edit mode: populate with expense data
        setSelectedColor(expense.color || generateRandomColor());
        amountEditor?.commands.setContent(`<p>$${expense.amount.toFixed(2)}</p>`);
        remarksEditor?.commands.setContent(`<p>${expense.description}</p>`);
        notesEditor?.commands.setContent(`<p>${expense.notes || ''}</p>`);
        setTags(expense.tags ? expense.tags.map(tag => ({ id: tag, text: tag })) : []);
        // Parse date from expense (format: YYYY-MM-DD)
        if (expense.date) {
          const [year, month, day] = expense.date.split('-').map(Number);
          setSelectedDate(new Date(year, month - 1, day));
        } else {
          setSelectedDate(new Date());
        }
      } else {
        // Add mode: reset to defaults
        setSelectedColor(generateRandomColor());
        amountEditor?.commands.setContent('<p>$25.50</p>');
        remarksEditor?.commands.setContent('<p>Weekly grocery shopping</p>');
        notesEditor?.commands.setContent('<p></p>');
        setTags([]);
        setSelectedDate(new Date());
      }
    }
  }, [open, loadTags, expense]);


  // Maximum allowed amount to prevent overflow
  const MAX_AMOUNT = 999999.99;
  const MAX_LENGTH = 12; // Including $ and decimal point (e.g., $999,999.99)

  // Editor for expense amount (bold, large)
  const amountEditor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Enter amount...",
      }),
    ],
    content: "<p>$25.50</p>",
    editorProps: {
      attributes: {
        class: "tiptap focus:outline-none font-bold text-4xl py-4 min-h-[80px]",
      },
      handleKeyDown: (view, event) => {
        const currentText = view.state.doc.textContent;
        
        // Prevent deleting the $ symbol
        if ((event.key === 'Backspace' || event.key === 'Delete') && 
            (currentText === '$' || currentText.length <= 1)) {
          event.preventDefault();
          return true;
        }
        
        return false;
      },
      handleTextInput: (view, from, to, text) => {
        // Only allow numbers and decimal point ($ is auto-added)
        const validChars = /^[0-9.]$/;
        if (!validChars.test(text)) {
          return true; // Block invalid input
        }
        
        // Check if adding this character would create more than 2 decimal places
        const currentText = view.state.doc.textContent;
        const beforeCursor = currentText.slice(0, from);
        const afterCursor = currentText.slice(to);
        const newText = beforeCursor + text + afterCursor;
        
        // Ensure $ stays at the beginning
        if (!newText.startsWith('$')) {
          const withDollar = '$' + newText.replace(/\$/g, '');
          const tr = view.state.tr.insertText(withDollar, 0, view.state.doc.content.size);
          view.dispatch(tr);
          return true;
        }
        
        // Check maximum length to prevent visual overflow
        if (newText.length > MAX_LENGTH) {
          return true; // Block if too long
        }
        
        // Check decimal places
        const decimalMatch = newText.match(/\.(\d*)/);
        if (decimalMatch && decimalMatch[1].length > 2) {
          return true; // Block if more than 2 decimal places
        }
        
        // Prevent multiple decimal points
        if (text === '.' && currentText.includes('.')) {
          return true;
        }
        
        // Check maximum amount
        const numericValue = parseFloat(newText.replace(/[^0-9.]/g, ''));
        if (!isNaN(numericValue) && numericValue > MAX_AMOUNT) {
          return true; // Block if exceeds maximum
        }
        
        return false; // Allow valid input
      },
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain') || '';
        // Filter to only numbers, decimal point, and dollar sign
        let filtered = text.replace(/[^0-9.$]/g, '');
        
        // Check maximum length to prevent visual overflow
        if (filtered.length > MAX_LENGTH) {
          filtered = filtered.slice(0, MAX_LENGTH);
        }
        
        // Limit to 2 decimal places
        const decimalMatch = filtered.match(/^(\$?)(\d*)(\.)?(\d*)/);
        if (decimalMatch && decimalMatch[4] && decimalMatch[4].length > 2) {
          filtered = decimalMatch[1] + decimalMatch[2] + (decimalMatch[3] || '') + decimalMatch[4].slice(0, 2);
        }
        
        // Check maximum amount
        const numericValue = parseFloat(filtered.replace(/[^0-9.]/g, ''));
        if (!isNaN(numericValue) && numericValue > MAX_AMOUNT) {
          return true; // Block paste if exceeds maximum
        }
        
        if (filtered !== text) {
          const { state } = view;
          const { from, to } = state.selection;
          const tr = state.tr.insertText(filtered, from, to);
          view.dispatch(tr);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      // Ensure currency symbol is always present
      const text = editor.getText().trim();
      
      // If empty or just whitespace, set to $
      if (!text) {
        editor.commands.setContent('<p>$</p>');
        return;
      }
      
      // If text doesn't start with $, add it
      if (!text.startsWith('$')) {
        const withDollar = '$' + text;
        editor.commands.setContent(`<p>${withDollar}</p>`);
        return;
      }
      
      // Format to ensure proper money format
      if (text && text !== '$' && text !== '.') {
        const match = text.match(/^(\$?)(\d*)(\.)?(\d*)/);
        if (match) {
          let formatted = '$'; // Always include $
          formatted += match[2] || '';
          if (match[3]) {
            formatted += '.' + (match[4] || '').slice(0, 2);
          }
          
          // Only update if different to avoid infinite loop
          if (editor.getText() !== formatted && !editor.isFocused) {
            editor.commands.setContent(`<p>${formatted}</p>`);
          }
        }
      }
    },
  });

  // Editor for remarks (regular font)
  const remarksEditor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Add remarks...",
      }),
    ],
    content: "<p>Weekly grocery shopping</p>",
    editorProps: {
      attributes: {
        class: "tiptap focus:outline-none text-base py-4 min-h-[60px]",
      },
    },
  });

  // Editor for notes (smaller font, muted color)
  const notesEditor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Add notes about this expense...",
      }),
    ],
    content: "<p></p>",
    editorProps: {
      attributes: {
        class: "tiptap focus:outline-none text-sm text-muted-foreground py-4 min-h-[50px]",
      },
    },
  });

  // Validation function
  const validateExpense = () => {
    const amountText = amountEditor?.getText().trim() || '';
    const remarksText = remarksEditor?.getText().trim() || '';
    
    // Validate amount - must not be empty or just $
    if (!amountText || amountText === '$' || amountText.length === 0) {
      alert('Please enter an amount');
      return false;
    }
    
    const numericAmount = parseFloat(amountText.replace(/[^0-9.]/g, ''));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      alert('Please enter a valid amount greater than $0.00');
      return false;
    }
    
    if (numericAmount > MAX_AMOUNT) {
      alert(`Amount cannot exceed $${MAX_AMOUNT.toFixed(2)}`);
      return false;
    }
    
    // Validate remarks - must not be empty or whitespace-only
    if (!remarksText || remarksText.length === 0) {
      alert('Please add a description for this expense');
      return false;
    }
    
    return true;
  };

  // Handle add/update expense
  const handleSubmitExpense = async () => {
    if (!validateExpense()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const amountText = amountEditor?.getText().trim() || '';
      const remarksText = remarksEditor?.getText().trim() || '';
      const notesText = notesEditor?.getText().trim() || '';
      const numericAmount = parseFloat(amountText.replace(/[^0-9.]/g, ''));
      
      // Format selected date (or use current date as fallback)
      const dateToUse = selectedDate || new Date();
      const formattedDate = `${dateToUse.getFullYear()}-${String(dateToUse.getMonth() + 1).padStart(2, '0')}-${String(dateToUse.getDate()).padStart(2, '0')}`;
      
      if (isEditMode && expense) {
        // Update existing expense
        const updatedExpense: Expense = {
          ...expense,
          description: remarksText,
          amount: numericAmount,
          date: formattedDate,
          tags: tags.length > 0 ? tags.map(tag => tag.text) : undefined,
          color: selectedColor,
          notes: notesText || undefined,
        };
        
        await updateExpense(updatedExpense);
        console.log('Expense updated successfully');
      } else {
        // Add new expense
        await addExpense({
          description: remarksText,
          amount: numericAmount,
          date: formattedDate,
          tags: tags.length > 0 ? tags.map(tag => tag.text) : undefined,
          color: selectedColor,
          createdAt: new Date().toISOString(),
          notes: notesText || undefined,
        });
        
        console.log('Expense added successfully');
      }
      
      // Reload tags to update the tag list with any newly created tags
      await loadTags();
      
      setOpen(false);
    } catch (error) {
      console.error(`Failed to ${isEditMode ? 'update' : 'add'} expense:`, error);
      alert(`Failed to ${isEditMode ? 'update' : 'add'} expense. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    setOpen(false);
  };

  // Handle dialog close - prevent accidental submissions
  const handleOpenChange = (newOpen: boolean) => {
    // Only close the dialog, don't trigger any submission
    if (!newOpen && isSubmitting) {
      // Prevent closing while submitting
      return;
    }
    setOpen(newOpen);
  };

  // If dialog is controlled externally (for editing), don't show trigger
  const isControlled = controlledOpen !== undefined;
  
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isControlled && (
        iconOnly ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer border-transparent">
                  <Plus className="h-5 w-5" />
                </Button>
              </DialogTrigger>
            </TooltipTrigger>
            <TooltipContent>
              <p>Add Expense</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <DialogTrigger asChild>
            <Button className="bg-slate-700 hover:bg-slate-800 text-white cursor-pointer border-transparent">
              <Plus className="mr-2 h-4 w-4" />
              Add Expense
            </Button>
          </DialogTrigger>
        )
      )}
      <DialogContent className="sm:max-w-[800px] max-h-[750px] p-0 flex flex-col">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // Only submit if explicitly clicking the button, not on Enter key
            // The handleSubmitExpense will be called by the button onClick
          }}
        >
        <DialogHeader className="pr-8 pl-12 pt-8 flex-shrink-0">
          <div className="flex items-center gap-3">
            <Popover open={colorPickerOpen} onOpenChange={setColorPickerOpen}>
              <ColorPicker
                value={parseColor(selectedColor)}
                onChange={(color) => {
                  const hexColor = color.toString('hex');
                  setSelectedColor(hexColor);
                }}
              >
                <ColorPickerTrigger asChild>
                  <Button
                    type="button"
                    className="h-8 w-8 rounded-xl cursor-pointer transition-colors p-0 border-2 border-gray-200 dark:border-gray-700"
                    style={{ backgroundColor: selectedColor }}
                    aria-label="Pick a color"
                  />
                </ColorPickerTrigger>
                <ColorPickerContent>
                  <ColorPickerArea />
                  <div className="flex items-center gap-2">
                    <ColorPickerEyeDropper 
                      onColorChange={(hexColor) => {
                        setSelectedColor(hexColor);
                      }}
                    />
                    <div className="flex flex-1 flex-col gap-2">
                      <ColorPickerHueSlider channel="hue" />
                      <ColorPickerAlphaSlider channel="alpha" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ColorPickerFormatSelect />
                    <ColorPickerInput />
                  </div>
                </ColorPickerContent>
              </ColorPicker>
            </Popover>
            <DialogTitle>{isEditMode ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
          </div>
        </DialogHeader>
        
        <div className="flex flex-col pr-8 pl-12 py-4 overflow-y-auto flex-1 min-h-0">
          {/* First Segment: Amount Editor (Bold, Large) */}
          <EditorContent 
            editor={amountEditor}
          />

          {/* Second Segment: Remarks Editor (Regular) */}
          <EditorContent 
            editor={remarksEditor}
          />

          {/* Third Segment: Notes Editor (Smaller, Muted) */}
          <EditorContent 
            editor={notesEditor}
          />

          {/* Tags and Date Section - Linear Style */}
          <div className="mt-6 pb-8 flex items-center gap-2">
            <Popover open={tagPopoverOpen} onOpenChange={setTagPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {tags.length > 0 ? (
                      <>
                        {/* Overlapping colored circles for selected tags */}
                        <div className="flex items-center">
                          {tags.slice(0, 3).map((tag, index) => {
                            const tagColor = getTagColor(tag.text) || 'rgb(148, 163, 184)';
                            return (
                              <div
                                key={tag.id}
                                className="w-4 h-4 rounded-full border-2 border-background"
                                style={{ 
                                  backgroundColor: tagColor,
                                  marginLeft: index > 0 ? '-6px' : '0'
                                }}
                              />
                            );
                          })}
                        </div>
                        <span>{tags.length} {tags.length === 1 ? 'tag' : 'tags'}</span>
                      </>
                    ) : (
                      <>
                        <Tag className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Tags</span>
                      </>
                    )}
                  </div>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0" align="start">
                <Command className="[&_[cmdk-input-wrapper]_svg]:hidden">
                  <div className="relative">
                    <CommandInput
                      placeholder="Change or add tags..."
                      value={tagSearch}
                      onValueChange={setTagSearch}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1 text-xs text-muted-foreground pointer-events-none">
                      <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                        L
                      </kbd>
                    </div>
                  </div>
                  <CommandList>
                    <CommandEmpty>
                      {tagSearch.trim() ? (
                        <div className="py-6 text-center text-sm">
                          <button
                            type="button"
                            className="text-primary hover:underline"
                            onClick={() => {
                              const newTag = { id: tagSearch.trim(), text: tagSearch.trim() };
                              if (!tags.some(t => t.text.toLowerCase() === newTag.text.toLowerCase())) {
                                setTags([...tags, newTag]);
                                setTagSearch("");
                                // Note: The new tag will appear in the list immediately because we combine availableTags with selected tags
                              }
                            }}
                          >
                            Create "{tagSearch.trim()}"
                          </button>
                        </div>
                      ) : (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                          No tags found
                        </div>
                      )}
                    </CommandEmpty>
                    <CommandGroup>
                      {(() => {
                        // Combine availableTags from store with currently selected tags that aren't in the store
                        const availableTagNames = new Set(availableTags.map(t => t.name.toLowerCase()));
                        const newTagsFromSelection = tags
                          .filter(t => !availableTagNames.has(t.text.toLowerCase()))
                          .map(t => ({ name: t.text, count: 0, color: getTagColor(t.text) }));
                        
                        // Merge and deduplicate
                        const allTags = [...availableTags, ...newTagsFromSelection];
                        
                        const filteredAndSortedTags = allTags
                          .filter((tag) => {
                            if (!tagSearch.trim()) return true;
                            return tag.name.toLowerCase().includes(tagSearch.toLowerCase());
                          })
                          .sort((a, b) => {
                            // Show selected tags first
                            const aSelected = tags.some(t => t.text.toLowerCase() === a.name.toLowerCase());
                            const bSelected = tags.some(t => t.text.toLowerCase() === b.name.toLowerCase());
                            if (aSelected !== bSelected) return aSelected ? -1 : 1;
                            
                            // Then sort by emoji first
                            const aHasEmoji = startsWithEmoji(a.name);
                            const bHasEmoji = startsWithEmoji(b.name);
                            if (aHasEmoji && !bHasEmoji) return -1;
                            if (!aHasEmoji && bHasEmoji) return 1;
                            return a.name.localeCompare(b.name);
                          });
                        
                        // Check if we should show "create new tag" option
                        const shouldShowCreateOption = tagSearch.trim() && 
                          !availableTagNames.has(tagSearch.trim().toLowerCase()) && 
                          !tags.some(t => t.text.toLowerCase() === tagSearch.trim().toLowerCase());
                        
                        return (
                          <>
                            {filteredAndSortedTags.map((tag) => {
                              const isSelected = tags.some(t => t.text.toLowerCase() === tag.name.toLowerCase());
                              const tagColor = tag.color || getTagColor(tag.name) || 'rgb(148, 163, 184)';
                              
                              return (
                                <CommandItem
                                  key={tag.name}
                                  value={tag.name}
                                  onSelect={() => {
                                    if (isSelected) {
                                      setTags(tags.filter(t => t.text.toLowerCase() !== tag.name.toLowerCase()));
                                    } else {
                                      setTags([...tags, { id: tag.name, text: tag.name }]);
                                    }
                                  }}
                                  className="cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 w-full">
                                    <Checkbox
                                      checked={isSelected}
                                      className="pointer-events-none"
                                    />
                                    <div
                                      className="w-3 h-3 rounded-full flex-shrink-0"
                                      style={{ backgroundColor: tagColor }}
                                    />
                                    <span className="flex-1">{tag.name}</span>
                                  </div>
                                </CommandItem>
                              );
                            })}
                            {shouldShowCreateOption && (
                              <CommandItem
                                value={tagSearch.trim()}
                                onSelect={(currentValue) => {
                                  // Create new tag using the current value (which is the search text)
                                  const newTag = { id: currentValue, text: currentValue };
                                  setTags([...tags, newTag]);
                                  setTagSearch("");
                                  // Note: The new tag will appear in the list immediately because we combine availableTags with selected tags
                                }}
                                className="cursor-pointer"
                              >
                                <div className="flex items-center gap-2 w-full">
                                  <div className="w-4 h-4" /> {/* Spacer for checkbox */}
                                  <div className="w-3 h-3 rounded-full flex-shrink-0 bg-muted" />
                                  <span className="flex-1 text-primary">Create "{tagSearch.trim()}"</span>
                                </div>
                              </CommandItem>
                            )}
                          </>
                        );
                      })()}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            
            <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
                >
                  {selectedDate ? format(selectedDate, "d MMMM yyyy") : "Select date"}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto min-w-[260px] p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date: Date | undefined) => {
                    setSelectedDate(date);
                    setDatePopoverOpen(false);
                  }}
                  className="rounded-lg border [--cell-size:2.75rem] md:[--cell-size:3rem]"
                  buttonVariant="ghost"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <DialogFooter className="pr-8 pl-12 pb-8 flex-shrink-0">
          <Button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSubmitExpense();
            }}
            disabled={isSubmitting}
            className="bg-slate-700 hover:bg-slate-800 text-white cursor-pointer border-transparent"
          >
            {isSubmitting 
              ? (isEditMode ? "Updating..." : "Adding...") 
              : (isEditMode ? "Update" : "Add Expense")
            }
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleCancel();
            }}
            disabled={isSubmitting}
            className="cursor-pointer border-transparent"
          >
            Cancel
          </Button>
        </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

