import { useState } from 'react'
import { Button } from '@pureui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { generateChatResponse } from '@/lib/ai'

export function AIDebugPanel() {
  const [logs, setLogs] = useState<string[]>([])
  const [testing, setTesting] = useState(false)

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`])
  }

  const testConnection = async () => {
    setTesting(true)
    setLogs([])
    
    try {
      addLog('🔍 Checking localStorage...')
      const provider = localStorage.getItem('ai_provider')
      const apiKey = localStorage.getItem('ai_api_key')
      
      addLog(`Provider: ${provider || 'NOT SET'}`)
      addLog(`API Key: ${apiKey ? '✅ Present (length: ' + apiKey.length + ')' : '❌ NOT SET'}`)
      
      if (!apiKey) {
        addLog('❌ No API key found. Please configure in settings.')
        setTesting(false)
        return
      }

      addLog('🚀 Sending test message...')
      const testMessages = [
        { role: 'user', content: 'Say "Hello! I am working!" and nothing else.' }
      ]

      const result = await generateChatResponse(testMessages)
      addLog('✅ Response received from AI SDK')
      addLog(`textStream present: ${!!result.textStream}`)

      if (!result.textStream) {
        addLog('❌ No textStream in result!')
        setTesting(false)
        return
      }

      addLog('📝 Starting to read stream...')
      let fullResponse = ''
      let chunkCount = 0

      for await (const chunk of result.textStream) {
        chunkCount++
        fullResponse += chunk
        addLog(`Chunk ${chunkCount}: "${chunk}"`)
      }

      if (chunkCount === 0) {
        addLog('⚠️ Stream completed but no chunks received!')
      } else {
        addLog(`✅ Success! Received ${chunkCount} chunks`)
        addLog(`Full response: "${fullResponse}"`)
      }

    } catch (error) {
      addLog('❌ ERROR: ' + (error instanceof Error ? error.message : String(error)))
      if (error instanceof Error && error.stack) {
        addLog('Stack: ' + error.stack)
      }
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>AI Connection Debugger</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={testConnection} 
          disabled={testing}
          className="w-full"
        >
          {testing ? 'Testing...' : 'Test AI Connection'}
        </Button>

        <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm h-96 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="text-gray-500">Click "Test AI Connection" to start debugging...</div>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="mb-1">{log}</div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

