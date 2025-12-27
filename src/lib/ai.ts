import { createOpenAI } from '@ai-sdk/openai'
import { createDeepSeek } from '@ai-sdk/deepseek'
import { streamText } from 'ai'

type ModelProvider = 'openai' | 'deepseek'

function getModel(provider: ModelProvider, apiKey: string) {
  console.log(`🏗️ Building ${provider} model with API key...`)
  
  if (provider === 'deepseek') {
    console.log('🤖 Using DeepSeek Provider (@ai-sdk/deepseek)')
    console.log('🌐 Base URL: https://api.deepseek.com/v1')
    const deepseekProvider = createDeepSeek({
      apiKey: apiKey,
    })
    console.log('✅ DeepSeek provider created, requesting deepseek-chat model')
    return deepseekProvider('deepseek-chat')
  } else {
    console.log('🤖 Using OpenAI Provider')
    const openai = createOpenAI({
      apiKey: apiKey,
    })
    console.log('✅ OpenAI provider created, requesting gpt-4o-mini model')
    return openai('gpt-4o-mini')
  }
}

export async function generateChatResponse(
  messages: { role: string; content: string }[],
  expenseContext?: string,
  provider?: ModelProvider,
  apiKey?: string
) {
  try {
    // Get settings from localStorage if not provided
    const selectedProvider = provider || (localStorage.getItem('ai_provider') as ModelProvider) || 'deepseek'
    const selectedApiKey = apiKey || localStorage.getItem('ai_api_key') || import.meta.env.VITE_DEEPSEEK_API_KEY || ''

    console.log('🔑 Provider:', selectedProvider)
    console.log('🔑 API Key present:', !!selectedApiKey)
    console.log('🔑 API Key length:', selectedApiKey.length)
    console.log('🔑 API Key preview:', selectedApiKey.substring(0, 10) + '...' + selectedApiKey.substring(selectedApiKey.length - 4))
    console.log('💬 Messages count:', messages.length)

    if (!selectedApiKey) {
      throw new Error('API key is required. Please configure it in settings.')
    }

    console.log('🔧 Creating model with provider:', selectedProvider)
    const model = getModel(selectedProvider, selectedApiKey)
    console.log('✅ Model created successfully')

    console.log('🚀 Calling streamText with model...')

    const result = await streamText({
      model: model,
      messages: messages.map(msg => ({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
      })),
      system: `You are a helpful financial assistant for an expense tracking application. 
You help users understand their spending patterns, provide financial advice, and answer questions about their expenses.
Be concise, friendly, and provide actionable insights.${expenseContext || ''}`,
      temperature: 0.7,
    })

    console.log('✅ streamText result received:', result)

    return result
  } catch (error) {
    console.error('❌ Error generating chat response:', error)
    if (error instanceof Error) {
      console.error('Error message:', error.message)
      console.error('Error stack:', error.stack)
    }
    throw error
  }
}

