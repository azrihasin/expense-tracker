import { useState } from 'react'
import { ChartRadialStacked } from './components/ChartRadialStacked'
import { ExpenseTable } from './components/ExpenseTable'
import { MonthExpenseChart } from './components/MonthExpenseChart'
import { ExpenseChat } from './components/ExpenseChat'
import { AIDebugPanel } from './components/AIDebugPanel'
import { TagOverview } from './components/TagOverview'
import { Card, CardContent } from './components/ui/card'
import { Button } from '@pureui/button'
import { TooltipProvider } from './components/ui/tooltip'

type TabType = 'balance' | 'expenses' | 'thisMonth' | 'tags' | 'saved' | 'debug'

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('thisMonth')

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="max-w-[1400px] w-full">
        <div className="flex items-center justify-center gap-20">
          {/* Left side - Metrics */}
          <div className="flex flex-col gap-8">
            {/* Your Balance */}
            <div 
              className={`flex flex-col cursor-pointer transition-opacity ${
                activeTab === 'balance' ? 'opacity-100' : 'opacity-60 hover:opacity-80'
              }`}
              onClick={() => setActiveTab('balance')}
            >
              <div className="text-5xl font-bold text-gray-900">$0</div>
              <div className="text-base font-normal text-gray-600 mt-1">Your Balance</div>
            </div>

            {/* Total Expenses */}
            <div 
              className={`flex flex-col cursor-pointer transition-opacity ${
                activeTab === 'expenses' ? 'opacity-100' : 'opacity-60 hover:opacity-80'
              }`}
              onClick={() => setActiveTab('expenses')}
            >
              <div className="text-5xl font-bold text-gray-900">$4,100</div>
              <div className="text-base font-normal text-gray-600 mt-1">
                Total Expenses
              </div>
            </div>

            {/* This Month */}
            <div 
              className={`flex flex-col cursor-pointer transition-opacity ${
                activeTab === 'thisMonth' ? 'opacity-100' : 'opacity-60 hover:opacity-80'
              }`}
              onClick={() => setActiveTab('thisMonth')}
            >
              <div className="text-5xl font-bold text-gray-900">$0</div>
              <div className="text-base font-normal text-gray-600 mt-1">This Month</div>
            </div>

            {/* Tags */}
            <div 
              className={`flex flex-col cursor-pointer transition-opacity ${
                activeTab === 'tags' ? 'opacity-100' : 'opacity-60 hover:opacity-80'
              }`}
              onClick={() => setActiveTab('tags')}
            >
              <div className="text-5xl font-bold text-purple-600">🏷️</div>
              <div className="text-base font-normal text-gray-600 mt-1">By Tags</div>
            </div>

            {/* Amount Saved */}
            <div 
              className={`flex flex-col cursor-pointer transition-opacity ${
                activeTab === 'saved' ? 'opacity-100' : 'opacity-60 hover:opacity-80'
              }`}
              onClick={() => setActiveTab('saved')}
            >
              <div className="text-5xl font-bold text-green-600">$7,200</div>
              <div className="text-base font-normal text-gray-600 mt-1">Amount Saved</div>
            </div>
          </div>

          {/* Right side - Content based on active tab */}
          <div className="flex items-center justify-center">
            {activeTab === 'balance' && (
              <div className="w-full min-w-[800px]">
                <ChartRadialStacked />
              </div>
            )}

            {activeTab === 'expenses' && (
              <div className="w-full min-w-[1200px]">
                <Card className="pt-0 max-h-[calc(100vh-12rem)] overflow-hidden">
                  <CardContent className="px-2 pt-6 sm:px-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Expense Details</h2>
                    <ExpenseTable />
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'thisMonth' && (
              <div className="w-full min-w-[800px]">
                <MonthExpenseChart />
              </div>
            )}

            {activeTab === 'tags' && (
              <div className="w-full min-w-[800px]">
                <TagOverview />
              </div>
            )}

            {activeTab === 'saved' && (
              <div className="w-full min-w-[800px]">
                <div className="min-h-[600px] max-h-[calc(100vh-12rem)] overflow-hidden">
                  <ExpenseChat />
                </div>
              </div>
            )}

            {activeTab === 'debug' && (
              <div className="w-full min-w-[800px] flex items-center justify-center">
                <AIDebugPanel />
              </div>
            )}
          </div>
        </div>

        {/* Debug button - bottom right corner */}
        <Button
          onClick={() => setActiveTab('debug')}
          className="fixed bottom-8 right-8 bg-gray-900 text-white px-4 py-2 rounded-full shadow-lg hover:bg-gray-800 transition-colors text-sm font-medium"
        >
          🐛 AI Debug
        </Button>
      </div>
    </div>
    </TooltipProvider>
  )
}

export default App
