"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const Message = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex w-full items-start gap-3", className)}
    {...props}
  />
))
Message.displayName = "Message"

interface MessageAvatarProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: string
}

const MessageAvatar = React.forwardRef<HTMLImageElement, MessageAvatarProps>(
  ({ className, src, alt, fallback, ...props }, ref) => {
    const [imgError, setImgError] = React.useState(false)

    if (!src || imgError) {
      return (
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium",
            className
          )}
        >
          {fallback || "AI"}
        </div>
      )
    }

    return (
      <img
        ref={ref}
        src={src}
        alt={alt}
        className={cn("h-8 w-8 shrink-0 rounded-full", className)}
        onError={() => setImgError(true)}
        {...props}
      />
    )
  }
)
MessageAvatar.displayName = "MessageAvatar"

const MessageContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-lg px-4 py-2 text-sm",
      className
    )}
    {...props}
  />
))
MessageContent.displayName = "MessageContent"

export { Message, MessageAvatar, MessageContent }

