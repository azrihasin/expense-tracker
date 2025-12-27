# Expense Tracker with AI Assistant

A modern expense tracking application with an AI-powered financial assistant, built with Vite, React, TypeScript, Tailwind CSS, and shadcn/ui.

## 🚀 Tech Stack

- **Vite** - Next generation frontend tooling
- **React 19** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Beautifully designed components
- **Vercel AI SDK** - AI integration with streaming support
- **DeepSeek** - AI model for financial assistance
- **prompt-kit** - AI interface components
- **IndexedDB** - Local data persistence

## 📦 Installation

1. Install dependencies:

```bash
npm install
```

2. Set up your DeepSeek API key:

Create a `.env.local` file in the root directory:

```env
VITE_DEEPSEEK_API_KEY=your_deepseek_api_key_here
```

Get your API key from [https://platform.deepseek.com/](https://platform.deepseek.com/)

For detailed setup instructions, see [AI_SETUP.md](./AI_SETUP.md)

## 🛠️ Development

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## 🎨 Adding shadcn/ui Components

To add shadcn/ui components to your project, you can use the CLI:

```bash
npx shadcn@latest add [component-name]
```

For example:
```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
```

Components will be added to `src/components/ui/` and can be imported like:

```tsx
import { Button } from "@/components/ui/button"
```

## 📁 Project Structure

```
src/
  ├── components/     # React components
  │   └── ui/        # shadcn/ui components (add via CLI)
  ├── lib/           # Utility functions
  │   └── utils.ts   # cn() helper for className merging
  ├── App.tsx        # Main app component
  ├── main.tsx       # App entry point
  └── index.css      # Global styles with Tailwind directives
```

## 🎯 Features

### Expense Management
- ✅ Track expenses with categories (Groceries, Utilities, Entertainment, etc.)
- ✅ View expense details in an interactive data table
- ✅ Visual spending breakdown with charts
- ✅ Monthly expense tracking
- ✅ Local data persistence with IndexedDB

### AI Financial Assistant
- 🤖 **AI-powered chat interface** in the "Amount Saved" tab
- 💬 **Real-time streaming responses** powered by DeepSeek
- 🎨 **Beautiful UI** with prompt-kit inspired components
- 📝 **Markdown support** for formatted responses
- 💡 Get personalized financial advice and spending insights

### Technical Features
- ✅ Hot Module Replacement (HMR)
- ✅ TypeScript support
- ✅ Tailwind CSS with CSS variables
- ✅ shadcn/ui component system
- ✅ Path aliases configured (`@/` maps to `src/`)
- ✅ Responsive design

## 📝 Notes

- The project uses CSS variables for theming, making it easy to customize colors
- All shadcn/ui components support dark mode out of the box
- Path aliases are configured in both `vite.config.ts` and `tsconfig.app.json`
