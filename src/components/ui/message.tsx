import * as React from "react"
import { cn } from "@/lib/utils"
import ReactMarkdown from "react-markdown"

interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  role: "user" | "assistant"
  content: string
}

const Message = React.forwardRef<HTMLDivElement, MessageProps>(
  ({ className, role, content, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex w-full gap-3 py-3",
        role === "user" ? "justify-end" : "justify-start",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-3 shadow-sm",
          role === "user"
            ? "bg-gray-900 text-white"
            : "bg-gray-100 text-gray-900"
        )}
      >
        {role === "assistant" ? (
          <div className="prose prose-sm max-w-none text-sm text-gray-900">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                ul: ({ children }) => <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>,
                ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>,
                li: ({ children }) => <li className="mb-1">{children}</li>,
                code: ({ children, ...props }) => {
                  const isInline = !props.node || props.node.position?.start.line === props.node.position?.end.line
                  return isInline ? (
                    <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-xs text-gray-800">
                      {children}
                    </code>
                  ) : (
                    <code className="block rounded-lg bg-gray-200 p-3 font-mono text-xs text-gray-800 my-2">
                      {children}
                    </code>
                  )
                },
                strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{content}</p>
        )}
      </div>
    </div>
  )
)
Message.displayName = "Message"

export { Message }

