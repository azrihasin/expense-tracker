"use client"

import { useState, useRef } from 'react'
import { Card, CardContent } from './ui/card'
import { Button } from '@pureui/button'
import { PromptInput, PromptInputTextarea, PromptInputActions, PromptInputAction } from './ui/prompt-input'
import {
  ChatContainerContent,
  ChatContainerRoot,
  ChatContainerScrollAnchor,
} from "@/components/ui/chat-container"
import { Markdown } from "@/components/prompt-kit/markdown"
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@/components/prompt-kit/message"
import { ScrollButton } from "@/components/ui/scroll-button"
import { SettingsDialog } from './SettingsDialog'
import { ArrowUp, Loader2, Settings } from 'lucide-react'
import { generateChatResponse } from '@/lib/ai'
import { useExpenseStore } from '@/store/expenseStore'
import { useEffect } from 'react'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export function ExpenseChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [provider, setProvider] = useState<'openai' | 'deepseek'>('deepseek')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { expenses, loadExpenses } = useExpenseStore()

  // Load expenses when component mounts
  useEffect(() => {
    loadExpenses()
  }, [loadExpenses])

  // Load provider and show welcome message
  useEffect(() => {
    const savedProvider = localStorage.getItem('ai_provider') as 'openai' | 'deepseek' | null
    if (savedProvider) {
      setProvider(savedProvider)
    }

    if (messages.length === 0) {
      const apiKey = localStorage.getItem('ai_api_key')
      if (apiKey) {
        const welcomeMessage: ChatMessage = {
          id: 'welcome',
          role: 'assistant',
          content: `Hi! I'm your AI financial assistant. I can help you:\n\n- Analyze your spending patterns\n- Answer questions about your expenses\n- Provide budgeting advice\n- Give insights on your financial habits\n\nJust ask me anything about your finances!`
        }
        setMessages([welcomeMessage])
      }
    }
  }, [])

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    
    if (!input.trim() || isLoading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Prepare expense context for the AI
      const expenseContext = expenses.length > 0
        ? `\n\nUser's Expense Data:\n${JSON.stringify(expenses.map(e => ({
            amount: e.amount,
            category: e.category,
            description: e.description,
            date: e.date
          })), null, 2)}`
        : '\n\nNo expense data available yet.'

      // Filter out the welcome message and prepare conversation history
      const conversationHistory = [...messages, userMessage]
        .filter(msg => msg.id !== 'welcome')
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }))

      console.log('📤 Sending request to AI...')
      const result = await generateChatResponse(conversationHistory, expenseContext)
      
      console.log('📥 Got result:', result)
      console.log('📥 textStream available:', !!result.textStream)
      
      let assistantContent = ''
      
      // Create a placeholder for the assistant message
      const assistantMessageId = (Date.now() + 1).toString()
      setMessages(prev => [...prev, {
        id: assistantMessageId,
        role: 'assistant',
        content: ''
      }])

      // Check if textStream is available
      if (!result.textStream) {
        throw new Error('No text stream available from AI response')
      }

      // Stream the response
      let chunkCount = 0
      try {
        for await (const textPart of result.textStream) {
          chunkCount++
          assistantContent += textPart
          console.log(`📝 Chunk ${chunkCount}:`, textPart)
          setMessages(prev => 
            prev.map(msg => 
              msg.id === assistantMessageId 
                ? { ...msg, content: assistantContent }
                : msg
            )
          )
        }
        console.log('✅ Streaming complete. Total chunks:', chunkCount)
        
        if (chunkCount === 0) {
          console.warn('⚠️ No chunks received from stream')
        }
      } catch (streamError) {
        console.error('❌ Error during streaming:', streamError)
        throw streamError
      }
    } catch (error) {
      console.error('Error getting AI response:', error)
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: error instanceof Error && error.message.includes('API key')
          ? 'Please configure your API key in the settings (click the settings icon at the top).'
          : 'I apologize, but I encountered an error. Please check your API key in settings and try again.'
      }
      
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleSettingsSave = () => {
    // Settings are saved to localStorage in SettingsDialog
    // Update the provider state
    const savedProvider = localStorage.getItem('ai_provider') as 'openai' | 'deepseek' | null
    if (savedProvider) {
      setProvider(savedProvider)
    }
    setSettingsOpen(false)
  }

  return (
    <div className="flex flex-col h-[600px] bg-gradient-to-br from-purple-100 via-pink-50 to-purple-100 rounded-3xl p-8 shadow-2xl">
      <Card className="flex flex-col h-full border-none shadow-xl bg-white/95 backdrop-blur">
        <CardContent className="flex flex-col h-full p-8">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Core building blocks for AI apps.
                </h1>
                <p className="text-lg text-gray-600 mb-4">
                  High-quality, accessible, and customizable components for AI interfaces.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
            <Button className="bg-black hover:bg-gray-800 text-white rounded-full px-6 py-2 text-sm">
              Get Started
            </Button>
          </div>

          {/* Chat Messages */}
          <div className="relative flex-1 min-h-0 mb-6">
            <ChatContainerRoot className="h-full">
              <ChatContainerContent className="space-y-4 p-4">
                {messages.map((message) => {
                  const isAssistant = message.role === "assistant"

                  return (
                    <Message
                      key={message.id}
                      className={
                        message.role === "user" ? "justify-end" : "justify-start"
                      }
                    >
                      {isAssistant && (
                        <MessageAvatar
                          fallback="AI"
                          className="bg-gradient-to-br from-blue-500 to-purple-600 text-white"
                        />
                      )}
                      <div className="max-w-[85%] flex-1 sm:max-w-[75%]">
                        {isAssistant ? (
                          <div className="bg-secondary text-foreground prose rounded-lg p-2">
                            <Markdown>{message.content}</Markdown>
                          </div>
                        ) : (
                          <MessageContent className="bg-primary text-primary-foreground">
                            {message.content}
                          </MessageContent>
                        )}
                      </div>
                    </Message>
                  )
                })}
                {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
                  <Message className="justify-start">
                    <MessageAvatar
                      fallback="AI"
                      className="bg-gradient-to-br from-blue-500 to-purple-600 text-white"
                    />
                    <div className="flex items-center gap-2 text-gray-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Thinking...</span>
                    </div>
                  </Message>
                )}
                <ChatContainerScrollAnchor />
              </ChatContainerContent>
              <div className="absolute right-7 bottom-4">
                <ScrollButton className="shadow-sm" />
              </div>
            </ChatContainerRoot>
          </div>

          {/* Input Area */}
          <div>
            <form onSubmit={handleSubmit}>
              <PromptInput className="bg-gray-50 border-gray-200 shadow-sm">
                <PromptInputTextarea
                  ref={textareaRef}
                  placeholder={`Message ${provider === 'deepseek' ? 'DeepSeek' : 'ChatGPT'}`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                  className="text-gray-700 placeholder:text-gray-400"
                />
                <PromptInputActions>
                  <PromptInputAction tooltip="Send">
                    <Button
                      type="submit"
                      disabled={!input.trim() || isLoading}
                      size="icon"
                      className="rounded-full h-9 w-9 bg-purple-500 hover:bg-purple-600 text-white"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowUp className="w-4 h-4" />
                      )}
                    </Button>
                  </PromptInputAction>
                </PromptInputActions>
              </PromptInput>
            </form>
          </div>
        </CardContent>
      </Card>
      
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onSave={handleSettingsSave}
      />
    </div>
  )
}

