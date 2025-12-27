"use client"

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'
import { Button } from '@pureui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { RadioGroup, RadioGroupItem } from './ui/radio-group'

type ModelProvider = 'openai' | 'deepseek'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (provider: ModelProvider, apiKey: string) => void
}

export function SettingsDialog({ open, onOpenChange, onSave }: SettingsDialogProps) {
  const [provider, setProvider] = useState<ModelProvider>('deepseek')
  const [apiKey, setApiKey] = useState('')

  // Load saved settings
  useEffect(() => {
    const savedProvider = localStorage.getItem('ai_provider') as ModelProvider | null
    const savedApiKey = localStorage.getItem('ai_api_key') || ''
    
    if (savedProvider) {
      setProvider(savedProvider)
    }
    if (savedApiKey) {
      setApiKey(savedApiKey)
    }
  }, [open])

  const handleSave = () => {
    if (!apiKey.trim()) {
      alert('Please enter an API key')
      return
    }
    
    localStorage.setItem('ai_provider', provider)
    localStorage.setItem('ai_api_key', apiKey)
    onSave(provider, apiKey)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>AI Settings</DialogTitle>
          <DialogDescription>
            Choose your AI model provider and enter your API key
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label>Model Provider</Label>
            <RadioGroup value={provider} onValueChange={(value) => setProvider(value as ModelProvider)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="deepseek" id="deepseek" />
                <Label htmlFor="deepseek" className="font-normal cursor-pointer">
                  DeepSeek
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="openai" id="openai" />
                <Label htmlFor="openai" className="font-normal cursor-pointer">
                  OpenAI
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key">
              {provider === 'deepseek' ? 'DeepSeek' : 'OpenAI'} API Key
            </Label>
            <Input
              id="api-key"
              type="password"
              placeholder={`Enter your ${provider === 'deepseek' ? 'DeepSeek' : 'OpenAI'} API key`}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {provider === 'deepseek' 
                ? 'Get your API key from https://platform.deepseek.com/'
                : 'Get your API key from https://platform.openai.com/api-keys'
              }
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

