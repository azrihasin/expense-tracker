# Quick Start Guide - AI Chatbot

## 🚀 Get Started in 3 Steps

### Step 1: Get Your API Key
Visit [https://platform.deepseek.com/](https://platform.deepseek.com/) and create an account to get your free API key.

### Step 2: Configure Environment
Create a file named `.env.local` in the project root with:

```env
VITE_DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxx
```

Replace `sk-xxxxxxxxxxxxxxxxxx` with your actual DeepSeek API key.

### Step 3: Start the App
```bash
npm run dev
```

## 💬 Using the AI Assistant

1. Open your browser to the local development URL (usually `http://localhost:5173`)
2. Click on the **"Amount Saved"** tab (the green **$7,200** number on the left)
3. You'll see the AI Financial Assistant interface
4. Start chatting!

## 📝 Example Questions to Try

- "How can I reduce my grocery expenses?"
- "What's the 50/30/20 budget rule?"
- "Give me tips for saving money"
- "How should I track my expenses effectively?"
- "What are some common budgeting mistakes?"

## 🎯 Features You'll See

- **Real-time streaming** - Watch responses appear as they're generated
- **Beautiful UI** - Modern chat interface with smooth animations
- **Smart formatting** - Markdown support for lists, emphasis, and code
- **Instant responses** - Powered by DeepSeek's fast AI model

## ❓ Troubleshooting

### "Please make sure your DeepSeek API key is configured"
- Check that `.env.local` exists in the project root (not in `src/`)
- Verify the variable name is exactly `VITE_DEEPSEEK_API_KEY`
- Restart the dev server after creating/modifying `.env.local`

### Can't see the chat interface
- Make sure you clicked on the "Amount Saved" tab (green number)
- Check browser console for any errors (F12)

### API key not working
- Verify your key is active on the DeepSeek platform
- Check you have available credits/quota
- Ensure there are no extra spaces in the `.env.local` file

## 📚 Need More Help?

See [AI_SETUP.md](./AI_SETUP.md) for detailed setup instructions and troubleshooting.

## 🎨 What Was Built

This implementation includes:
- ✅ Chat interface with streaming responses
- ✅ Message history
- ✅ Auto-scrolling
- ✅ Loading states
- ✅ Error handling
- ✅ Keyboard shortcuts (Enter to send, Shift+Enter for new line)
- ✅ Responsive design
- ✅ Markdown formatting

Built with:
- [Vercel AI SDK](https://ai-sdk.dev/)
- [DeepSeek](https://platform.deepseek.com/)
- [prompt-kit](https://www.prompt-kit.com/) inspired design

Enjoy your new AI financial assistant! 🎉

