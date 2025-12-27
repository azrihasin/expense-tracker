import * as React from "react"
import { cn } from "@/lib/utils"

const PromptInput = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "relative flex items-center gap-2 rounded-2xl border bg-background p-2",
      className
    )}
    {...props}
  />
))
PromptInput.displayName = "PromptInput"

const PromptInputTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  
  React.useImperativeHandle(ref, () => textareaRef.current!)

  const adjustHeight = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px'
    }
  }

  React.useEffect(() => {
    adjustHeight()
  }, [props.value])

  return (
    <textarea
      ref={textareaRef}
      className={cn(
        "flex-1 resize-none bg-transparent px-2 py-1.5 text-sm placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 max-h-[120px] overflow-y-auto",
        className
      )}
      rows={1}
      onInput={adjustHeight}
      {...props}
    />
  )
})
PromptInputTextarea.displayName = "PromptInputTextarea"

const PromptInputActions = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center gap-1", className)}
    {...props}
  />
))
PromptInputActions.displayName = "PromptInputActions"

interface PromptInputActionProps extends React.HTMLAttributes<HTMLDivElement> {
  tooltip?: string
}

const PromptInputAction = React.forwardRef<
  HTMLDivElement,
  PromptInputActionProps
>(({ className, tooltip, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative", className)}
    title={tooltip}
    {...props}
  >
    {children}
  </div>
))
PromptInputAction.displayName = "PromptInputAction"

export { PromptInput, PromptInputTextarea, PromptInputActions, PromptInputAction }

