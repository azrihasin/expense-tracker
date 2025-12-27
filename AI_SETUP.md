# AI Chatbot Setup Guide

This expense tracker now includes an AI-powered financial assistant in the "Amount Saved" tab, built with [prompt-kit](https://www.prompt-kit.com/) and [Vercel AI SDK](https://ai-sdk.dev/).

## Setup Instructions

### 1. Get Your DeepSeek API Key

1. Visit [https://platform.deepseek.com/](https://platform.deepseek.com/)
2. Sign up or log in to your account
3. Navigate to API Keys section
4. Create a new API key

### 2. Configure Environment Variables

Create a `.env.local` file in the root of your project:

```env
VITE_DEEPSEEK_API_KEY=your_deepseek_api_key_here
```

Replace `your_deepseek_api_key_here` with your actual DeepSeek API key.

### 3. Run the Application

```bash
npm run dev
```

### 4. Use the AI Assistant

1. Navigate to the "Amount Saved" tab (the green $7,200 section)
2. Start chatting with your AI financial assistant!
3. Ask questions like:
   - "How can I reduce my expenses?"
   - "What's a good budget strategy?"
   - "Help me analyze my spending patterns"

## Features

- 💬 **Real-time streaming responses** - See AI responses as they're generated
- 🎨 **Beautiful UI** - Built with prompt-kit components matching the design
- 📱 **Responsive design** - Works on all screen sizes
- 🤖 **Powered by DeepSeek** - Fast and intelligent responses
- 📝 **Markdown support** - Formatted responses with lists, code blocks, etc.

## Architecture

- **Frontend**: React with TypeScript
- **AI Components**: Custom prompt-kit inspired components
- **AI SDK**: Vercel AI SDK with DeepSeek provider
- **Styling**: Tailwind CSS

## Files Created

- `src/components/ui/prompt-input.tsx` - Chat input component
- `src/components/ui/message.tsx` - Message display component
- `src/components/ui/chat-container.tsx` - Chat container component
- `src/components/ExpenseChat.tsx` - Main chat component
- `src/lib/ai.ts` - AI SDK configuration

## Troubleshooting

### "Please make sure your DeepSeek API key is configured"

Make sure you:
1. Created the `.env.local` file in the project root
2. Added the `VITE_DEEPSEEK_API_KEY` variable
3. Restarted the development server after adding the env file

### API Key not working

- Verify your API key is correct on the DeepSeek platform
- Check if you have sufficient credits/quota
- Ensure there are no extra spaces in your `.env.local` file

## Resources

- [DeepSeek Documentation](https://platform.deepseek.com/docs)
- [Vercel AI SDK Documentation](https://ai-sdk.dev/)
- [Prompt Kit Components](https://www.prompt-kit.com/)

