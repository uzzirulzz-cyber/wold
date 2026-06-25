'use client'

import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { GlassCard, SectionHeader, StatCard, StatusPill, TableSkeleton, EmptyState } from '@/components/shared'
import { ChartCard, GradientAreaChart, DualLineChart, DonutChart, GradientBarChart, COLORS } from '@/components/charts'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  DollarSign, ShoppingBag, Users, TrendingUp, Package, AlertTriangle, Ticket, Star, Activity, Eye, RefreshCw, Download, ArrowRight,
  Receipt, Plus, Trash2, Wallet,
  Boxes, KeyRound, Plug, Settings2, Pencil, Save, X, CheckCircle2, XCircle, Search,
} from 'lucide-react'
import { useState } from 'react'
import { useNav } from '@/lib/nav-store'
import { motion } from 'framer-motion'
import { formatPKR, formatPKRCompact } from '@/lib/currency'
import { toast } from 'sonner'

type Dashboard = {
  stats: Record<string, number>
  deltas: Record<string, number>
  profit?: {
    grossRevenue: number
    totalPurchaseCost: number
    channelFeeRate: number
    totalChannelFee: number
    totalDiscount: number
    totalExpenses: number
    expenseByCategory: Record<string, number>
    netProfit: number
    profitMargin: number
    todaysNetProfit: number
    monthlyNetProfit: number
    breakdown: { label: string; value: number; type: string }[]
  }
  expenses?: { id: string; category: string; description: string; amount: number; date: string; recurring: string }[]
  topProducts: any[]
  bestCategories: { name: string; revenue: number; orders: number }[]
  inventoryAlerts: any[]
  revenueSeries: { date: string; revenue: number; orders: number }[]
  monthlySeries: { label: string; revenue: number; orders: number }[]
  paymentDistribution: { name: string; value: number }[]
  orderStatusDistribution: { name: string; value: number }[]
  recentOrders: any[]
}

export function DashboardView() {
  const { setView } = useNav()
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly')
  const { data, isLoading, refetch, isFetching } = useQuery<Dashboard>({
    queryKey: ['dashboard'],
    queryFn: () => fetch('/api/dashboard').then((r) => r.json()),
    refetchInterval: 30000,
  })

  const stats = data?.stats
  const deltas = data?.deltas

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Dashboard"
        subtitle="Real-time overview of your digital marketplace performance"
        icon={Activity}
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button size="sm" className="pb-gradient-brand" onClick={() => setView('reports')}>
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
          </>
        }
      />

      {/* Live visitors banner */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pb-glass relative overflow-hidden rounded-2xl p-5">
        <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-orange-500/10 to-blue-500/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            <div>
              <p className="text-sm font-semibold">Live Visitors</p>
              <p className="text-xs text-muted-foreground">Real-time active users on your store</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-3xl font-bold pb-count text-emerald-500">{stats?.liveVisitors ?? '—'}</p>
              <p className="text-xs text-muted-foreground">online now</p>
            </div>
            <div className="hidden h-12 w-px bg-border sm:block" />
            <div className="text-right">
              <p className="text-2xl font-bold pb-count">{stats?.conversionRate ?? '—'}%</p>
              <p className="text-xs text-muted-foreground">conversion rate</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stat cards */}
      {isLoading || !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-32 rounded-2xl bg-muted pb-shimmer" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Revenue" value={stats.totalRevenue} prefix="Rs " icon={DollarSign} delta={deltas.totalRevenue} deltaLabel="vs last month" gradient="bg-gradient-to-br from-red-500 to-orange-500" delay={0} />
            <StatCard title="Today's Revenue" value={stats.todaysRevenue} prefix="Rs " icon={TrendingUp} delta={deltas.todaysRevenue} deltaLabel="vs yesterday" gradient="bg-gradient-to-br from-orange-500 to-amber-500" delay={0.05} />
            <StatCard title="Monthly Revenue" value={stats.monthlyRevenue} prefix="Rs " icon={DollarSign} delta={deltas.monthlyRevenue} deltaLabel="vs last month" gradient="bg-gradient-to-br from-blue-500 to-cyan-500" delay={0.1} />
            <StatCard title="Total Orders" value={stats.totalOrders} icon={ShoppingBag} delta={deltas.totalOrders} deltaLabel="vs last month" gradient="bg-gradient-to-br from-violet-500 to-purple-500" delay={0.15} />
            <StatCard title="Pending Orders" value={stats.pendingOrders} icon={Package} gradient="bg-gradient-to-br from-amber-500 to-orange-500" delay={0.2} />
            <StatCard title="Completed Orders" value={stats.completedOrders} icon={ShoppingBag} gradient="bg-gradient-to-br from-emerald-500 to-teal-500" delay={0.25} />
            <StatCard title="Failed Orders" value={stats.failedOrders} icon={AlertTriangle} gradient="bg-gradient-to-br from-red-500 to-rose-500" delay={0.3} />
            <StatCard title="Active Users" value={stats.activeUsers} icon={Users} delta={deltas.activeUsers} deltaLabel="vs last month" gradient="bg-gradient-to-br from-blue-500 to-indigo-500" delay={0.35} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Registered Users" value={stats.registeredUsers} icon={Users} delta={deltas.registeredUsers} deltaLabel="vs last month" gradient="bg-gradient-to-br from-cyan-500 to-blue-500" delay={0} />
            <StatCard title="New Customers" value={stats.newCustomers} icon={Users} delta={deltas.newCustomers} deltaLabel="last 14 days" gradient="bg-gradient-to-br from-pink-500 to-rose-500" delay={0.05} />
            <StatCard title="Refund Requests" value={stats.refundRequests} icon={AlertTriangle} delta={deltas.refundRequests} deltaLabel="vs last month" gradient="bg-gradient-to-br from-orange-500 to-red-500" delay={0.1} />
            <StatCard title="Support Tickets" value={stats.supportTickets} icon={Ticket} delta={deltas.supportTickets} deltaLabel="open tickets" gradient="bg-gradient-to-br from-slate-500 to-slate-700" delay={0.15} />
          </div>
        </>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          title="Revenue Analytics"
          subtitle="Track earnings over time"
          className="lg:col-span-2"
          action={
            <Tabs value={range} onValueChange={(v) => setRange(v as any)}>
              <TabsList className="h-8">
                <TabsTrigger value="daily" className="text-xs">Daily</TabsTrigger>
                <TabsTrigger value="weekly" className="text-xs">Weekly</TabsTrigger>
                <TabsTrigger value="monthly" className="text-xs">Monthly</TabsTrigger>
                <TabsTrigger value="yearly" className="text-xs">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          {range === 'daily' && <GradientAreaChart data={data?.revenueSeries || []} dataKey="revenue" xKey="date" />}
          {range === 'monthly' && <DualLineChart data={data?.monthlySeries || []} />}
          {(range === 'weekly' || range === 'yearly') && (
            <GradientBarChart data={range === 'weekly' ? (data?.monthlySeries || []) : (data?.monthlySeries || [])} />
          )}
        </ChartCard>

        <ChartCard title="Order Status" subtitle="Distribution by status">
          {data?.orderStatusDistribution?.length ? (
            <DonutChart data={data.orderStatusDistribution} height={240} />
          ) : <TableSkeleton rows={4} cols={1} />}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Payment Methods" subtitle="Revenue by gateway" className="lg:col-span-1">
          {data?.paymentDistribution?.length ? (
            <DonutChart data={data.paymentDistribution} height={240} />
          ) : <TableSkeleton rows={4} cols={1} />}
        </ChartCard>

        <ChartCard title="Best Categories" subtitle="Top performing product types" className="lg:col-span-2">
          {data?.bestCategories?.length ? (
            <GradientBarChart data={data.bestCategories.map((c) => ({ label: c.name, revenue: c.revenue }))} height={240} />
          ) : <TableSkeleton rows={4} cols={1} />}
        </ChartCard>
      </div>

      {/* Bottom row: top products, inventory, recent orders */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Top products */}
        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Top Selling Products</p>
              <p className="text-xs text-muted-foreground">Best performers this month</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView('products')}>View all <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
          </div>
          <ScrollArea className="h-[300px] pr-2">
            <div className="space-y-3">
              {(data?.topProducts || []).map((p, i) => {
                const images = JSON.parse(p.images || '[]') as string[]
                return (
                  <div key={p.id} className="flex items-center gap-3">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white ${i < 3 ? 'pb-gradient-brand' : 'bg-muted text-muted-foreground'}`}>{i + 1}</span>
                    <img src={images[0]} alt={p.name} className="h-10 w-10 rounded-lg object-cover ring-1 ring-border" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.type} · {p.salesCount} sales</p>
                    </div>
                    <p className="text-sm font-semibold text-emerald-600">{formatPKR(p.price)}</p>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </GlassCard>

        {/* Inventory alerts */}
        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Inventory Alerts</p>
              <p className="text-xs text-muted-foreground">Low & out-of-stock items</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView('inventory')}>Manage <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
          </div>
          <ScrollArea className="h-[300px] pr-2">
            <div className="space-y-2">
              {(data?.inventoryAlerts || []).map((p) => (
                <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-2.5">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${p.stock === 0 ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${p.stock === 0 ? 'text-red-500' : 'text-amber-500'}`}>{p.stock}</p>
                    <p className="text-[10px] text-muted-foreground">in stock</p>
                  </div>
                </div>
              ))}
              {(data?.inventoryAlerts || []).length === 0 && (
                <EmptyState icon={Package} title="All stocked up!" description="No inventory alerts." />
              )}
            </div>
          </ScrollArea>
        </GlassCard>

        {/* Recent orders */}
        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Recent Orders</p>
              <p className="text-xs text-muted-foreground">Latest customer purchases</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView('orders')}>All orders <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
          </div>
          <ScrollArea className="h-[300px] pr-2">
            <div className="space-y-2">
              {(data?.recentOrders || []).map((o) => (
                <div key={o.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg pb-gradient-blue text-white">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{o.orderNumber}</p>
                    <p className="truncate text-xs text-muted-foreground">{o.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatPKR(o.total)}</p>
                    <StatusPill status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </GlassCard>
      </div>

      {/* ===== Inventory Management Section ===== */}
      <InventoryManagementSection />

      {/* ===== Profit Analytics Section ===== */}
      {data?.profit && (
        <div className="space-y-4">
          <GlassCard className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-foreground">💰 Profit Analytics</p>
                <p className="text-xs text-muted-foreground">Net Profit = Selling Revenue − Purchase Cost − 20% Channel Fee</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold pb-gradient-text pb-count">{formatPKR(data.profit.netProfit)}</p>
                <p className="text-xs text-muted-foreground">Net Profit · {data.profit.profitMargin}% margin</p>
              </div>
            </div>

            {/* Profit stat cards */}
            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">Gross Revenue</p>
                <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400 pb-count">{formatPKRCompact(data.profit.grossRevenue)}</p>
              </div>
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
                <p className="text-[10px] font-semibold uppercase text-red-600 dark:text-red-400">Purchase Cost</p>
                <p className="mt-1 text-lg font-bold text-red-600 dark:text-red-400 pb-count">−{formatPKRCompact(data.profit.totalPurchaseCost)}</p>
              </div>
              <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3">
                <p className="text-[10px] font-semibold uppercase text-orange-600 dark:text-orange-400">Channel Fee (20%)</p>
                <p className="mt-1 text-lg font-bold text-orange-600 dark:text-orange-400 pb-count">−{formatPKRCompact(data.profit.totalChannelFee)}</p>
              </div>
              <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-3">
                <p className="text-[10px] font-semibold uppercase text-yellow-600 dark:text-yellow-400">Net Profit</p>
                <p className="mt-1 text-lg font-bold text-yellow-600 dark:text-yellow-400 pb-count">{formatPKRCompact(data.profit.netProfit)}</p>
              </div>
            </div>

            {/* Breakdown bar */}
            <div className="px-4 pb-4">
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="mb-3 text-xs font-semibold text-muted-foreground">Profit Breakdown</p>
                <div className="space-y-2.5">
                  {data.profit.breakdown.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className={`font-bold pb-count ${
                        item.type === 'result' ? 'text-yellow-600 dark:text-yellow-400 text-base' :
                        item.type === 'positive' ? 'text-emerald-600 dark:text-emerald-400' :
                        'text-red-600 dark:text-red-400'
                      }`}>
                        {item.value > 0 ? '+' : ''}{formatPKR(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
                {/* Visual bar */}
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted">
                  {(() => {
                    const total = data.profit.grossRevenue || 1
                    const costPct = (data.profit.totalPurchaseCost / total) * 100
                    const feePct = (data.profit.totalChannelFee / total) * 100
                    const profitPct = (data.profit.netProfit / total) * 100
                    return (
                      <>
                        <div style={{ width: `${Math.max(costPct, 0)}%` }} className="bg-red-500/70" title="Purchase Cost" />
                        <div style={{ width: `${Math.max(feePct, 0)}%` }} className="bg-orange-500/70" title="Channel Fee" />
                        <div style={{ width: `${Math.max(profitPct, 0)}%` }} className="bg-yellow-500" title="Net Profit" />
                      </>
                    )
                  })()}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500/70" /> Cost ({Math.round((data.profit.totalPurchaseCost / (data.profit.grossRevenue || 1)) * 100)}%)</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500/70" /> Fee (20%)</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-500" /> Profit ({data.profit.profitMargin}%)</span>
                </div>
              </div>
            </div>

            {/* Today & Monthly profit */}
            <div className="grid grid-cols-2 gap-3 px-4 pb-4">
              <div className="rounded-xl border border-border bg-background/40 p-3">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Today's Net Profit</p>
                <p className="mt-1 text-lg font-bold pb-count">{formatPKR(data.profit.todaysNetProfit)}</p>
              </div>
              <div className="rounded-xl border border-border bg-background/40 p-3">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Monthly Net Profit</p>
                <p className="mt-1 text-lg font-bold pb-count">{formatPKR(data.profit.monthlyNetProfit)}</p>
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* ===== Expense Management Section ===== */}
      <ExpenseManagementSection expenses={data?.expenses || []} expenseByCategory={data?.profit?.expenseByCategory || {}} totalExpenses={data?.profit?.totalExpenses || 0} />

      {/* Quick stats footer cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Products', value: stats?.totalProducts, icon: Package, color: 'from-violet-500 to-purple-500', view: 'products' as const },
          { label: 'Active Coupons', value: stats?.totalCoupons, icon: Ticket, color: 'from-orange-500 to-red-500', view: 'marketing' as const },
          { label: 'Pending Reviews', value: stats?.pendingReviews, icon: Star, color: 'from-amber-500 to-yellow-500', view: 'products' as const },
          { label: 'Available Licenses', value: stats?.licenseKeys, icon: Ticket, color: 'from-emerald-500 to-teal-500', view: 'inventory' as const },
        ].map((q) => (
          <button key={q.label} onClick={() => setView(q.view)} className="pb-glass flex items-center gap-3 rounded-2xl p-4 pb-lift text-left">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${q.color} text-white`}>
              <q.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold pb-count">{q.value ?? '—'}</p>
              <p className="text-xs text-muted-foreground">{q.label}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ===== Expense Management Section ===== */
const EXPENSE_CATEGORIES = [
  { key: 'Rent', icon: '🏠', color: 'from-blue-500 to-cyan-500' },
  { key: 'Salary', icon: '👥', color: 'from-emerald-500 to-teal-500' },
  { key: 'Bills', icon: '💡', color: 'from-orange-500 to-amber-500' },
  { key: 'Utilities', icon: '⚡', color: 'from-violet-500 to-purple-500' },
  { key: 'Marketing', icon: '📢', color: 'from-pink-500 to-rose-500' },
  { key: 'Other', icon: '📦', color: 'from-slate-500 to-slate-700' },
]

function ExpenseManagementSection({
  expenses,
  expenseByCategory,
  totalExpenses,
}: {
  expenses: { id: string; category: string; description: string; amount: number; date: string; recurring: string }[]
  expenseByCategory: Record<string, number>
  totalExpenses: number
}) {
  const qc = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)

  const deleteMut = useMutation({
    mutationFn: (id: string) => fetch(`/api/expenses/${id}`, { method: 'DELETE' }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Expense deleted')
    },
  })

  const addMut = useMutation({
    mutationFn: (body: any) => fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Expense added')
      setAddOpen(false)
    },
  })

  return (
    <GlassCard className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-md">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Operating Expenses</p>
            <p className="text-xs text-muted-foreground">Rent, salary, bills & other costs — deducted from net profit</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Total Monthly Expenses</p>
            <p className="text-lg font-bold text-red-500 pb-count">{formatPKR(totalExpenses)}</p>
          </div>
          <Button size="sm" className="pb-gradient-brand" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Expense
          </Button>
        </div>
      </div>

      {/* Category summary cards */}
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
        {EXPENSE_CATEGORIES.map((cat) => {
          const amount = expenseByCategory[cat.key] || 0
          return (
            <div key={cat.key} className="rounded-xl border border-border bg-muted/20 p-3 text-center">
              <div className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${cat.color} text-white`}>
                <span className="text-sm">{cat.icon}</span>
              </div>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">{cat.key}</p>
              <p className="mt-0.5 text-sm font-bold pb-count">{formatPKRCompact(amount)}</p>
            </div>
          )
        })}
      </div>

      {/* Expense list */}
      <div className="max-h-64 overflow-y-auto pb-scroll px-4 pb-4">
        {expenses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Wallet className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">No expenses recorded</p>
            <p className="text-xs text-muted-foreground">Click "Add Expense" to record rent, salary, bills, etc.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {expenses.map((e) => {
              const cat = EXPENSE_CATEGORIES.find((c) => c.key === e.category) || EXPENSE_CATEGORIES[5]
              return (
                <div key={e.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-3 transition hover:bg-accent/30">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${cat.color} text-white`}>
                    <span className="text-xs">{cat.icon}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="text-xs text-muted-foreground">{e.category} · {e.recurring}</p>
                  </div>
                  <p className="text-sm font-bold text-red-500 pb-count">{formatPKR(e.amount)}</p>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground hover:text-red-500" onClick={() => deleteMut.mutate(e.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add Expense Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <ExpenseForm onSubmit={(body) => addMut.mutate(body)} loading={addMut.isPending} />
        </DialogContent>
      </Dialog>
    </GlassCard>
  )
}

function ExpenseForm({ onSubmit, loading }: { onSubmit: (body: any) => void; loading: boolean }) {
  const [category, setCategory] = useState('Rent')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [recurring, setRecurring] = useState('monthly')

  const submit = () => {
    if (!description.trim()) { toast.error('Description is required'); return }
    if (!amount || isNaN(Number(amount))) { toast.error('Enter a valid amount'); return }
    onSubmit({ category, description: description.trim(), amount: Number(amount), recurring })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Category</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c.key} value={c.key}>{c.icon} {c.key}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Description</Label>
        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Office rent — June 2026" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Amount (Rs)</Label>
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="80000" />
        </div>
        <div className="space-y-1.5">
          <Label>Frequency</Label>
          <Select value={recurring} onValueChange={setRecurring}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
              <SelectItem value="one-time">One-time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button className="pb-gradient-brand" onClick={submit} disabled={loading}>
          {loading ? 'Adding...' : 'Add Expense'}
        </Button>
      </DialogFooter>
    </div>
  )
}

/* ===== Inventory Management Section ===== */
type InventoryItem = {
  id: string
  name: string
  type: string
  sku: string
  stock: number
  price: number
  value: number
  status: string
  hasLicenseKeys: boolean
}

type InventorySummary = {
  totalProducts: number
  totalStock: number
  totalValue: number
  lowStockCount: number
  outOfStockCount: number
  availableKeys: number
  usedKeys: number
}

type LicenseKey = {
  id: string
  productId: string
  productName: string
  key: string
  status: string
  orderId: string | null
  createdAt: string
}

const SUPPLIERS_STATUS = [
  { id: 'SUP-01', name: 'CDKeys Wholesale', endpoint: 'api.cdkeys.com/v2', lastSync: '2 min ago', status: 'active', items: 142 },
  { id: 'SUP-02', name: 'GameStop Connect', endpoint: 'api.gamestop.com/sync', lastSync: '14 min ago', status: 'active', items: 38 },
  { id: 'SUP-03', name: 'Steam Distributor', endpoint: 'partner.steampowered.com', lastSync: '1 hour ago', status: 'active', items: 0 },
  { id: 'SUP-04', name: 'Eneba Reseller', endpoint: 'api.eneba.com/v1', lastSync: '5 hours ago', status: 'paused', items: 0 },
]

function InventoryManagementSection() {
  const { setView } = useNav()
  const qc = useQueryClient()
  const [editId, setEditId] = useState<string | null>(null)
  const [editStock, setEditStock] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'low' | 'out' | 'healthy'>('all')

  const { data, isLoading } = useQuery<{ summary: InventorySummary; items: InventoryItem[]; lowStock: any[]; outOfStock: any[] }>({
    queryKey: ['inventory', 'dashboard'],
    queryFn: () => fetch('/api/inventory').then((r) => r.json()),
  })
  const summary = data?.summary
  const allItems = data?.items || []

  const { data: keysData } = useQuery<{ keys: LicenseKey[] }>({
    queryKey: ['license-keys', 'dashboard'],
    queryFn: () => fetch('/api/license-keys').then((r) => r.json()),
  })
  const keys = keysData?.keys || []
  const availableKeys = keys.filter((k) => k.status === 'available').length
  const assignedKeys = keys.filter((k) => k.status === 'assigned').length
  const usedKeys = keys.filter((k) => k.status === 'used').length

  // Filter items by search + status filter
  const filteredItems = allItems.filter((it) => {
    if (search && !it.name.toLowerCase().includes(search.toLowerCase()) && !it.sku.toLowerCase().includes(search.toLowerCase())) return false
    if (filter === 'low' && !(it.stock > 0 && it.stock < 15)) return false
    if (filter === 'out' && it.stock !== 0) return false
    if (filter === 'healthy' && it.stock < 15) return false
    return true
  })

  const syncMut = useMutation({
    mutationFn: () => new Promise((res) => setTimeout(res, 900)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'dashboard'] })
      toast.success('Sync complete', { description: 'Pulled latest stock from all suppliers.' })
    },
  })

  const adjustMut = useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) =>
      fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock }),
      }).then((r) => {
        if (!r.ok) throw new Error('Failed to update stock')
        return r.json()
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory', 'dashboard'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Stock updated', { description: 'Inventory refreshed.' })
      setEditId(null)
      setEditStock('')
    },
    onError: () => toast.error('Failed to update stock'),
  })

  const generateKeysMut = useMutation({
    mutationFn: (body: any) =>
      fetch('/api/license-keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['license-keys', 'dashboard'] })
      toast.success('Keys generated', { description: 'New license keys added to the pool.' })
    },
  })

  const startEdit = (it: InventoryItem) => {
    setEditId(it.id)
    setEditStock(String(it.stock))
  }
  const saveEdit = (id: string) => {
    const n = Number(editStock)
    if (isNaN(n) || n < 0) { toast.error('Enter a valid non-negative number'); return }
    adjustMut.mutate({ id, stock: n })
  }
  const cancelEdit = () => { setEditId(null); setEditStock('') }

  const maskKey = (key: string) => {
    const parts = key.split('-')
    if (parts.length < 2) return '••••-••••-••••'
    return parts.map((p, i) => (i === parts.length - 1 ? p : '•'.repeat(Math.max(4, p.length)))).join('-')
  }

  const miniStats = [
    { label: 'Total Products', value: summary?.totalProducts ?? '—', icon: Package, gradient: 'from-blue-500 to-cyan-500', delay: 0 },
    { label: 'Stock Units', value: summary?.totalStock ?? '—', icon: Boxes, gradient: 'from-orange-500 to-red-500', delay: 0.04 },
    { label: 'Inventory Value', value: summary ? formatPKRCompact(summary.totalValue) : '—', icon: DollarSign, gradient: 'from-emerald-500 to-teal-500', delay: 0.08 },
    { label: 'Low Stock', value: summary?.lowStockCount ?? '—', icon: AlertTriangle, gradient: 'from-amber-500 to-yellow-500', delay: 0.12 },
    { label: 'Out of Stock', value: summary?.outOfStockCount ?? '—', icon: XCircle, gradient: 'from-red-500 to-rose-500', delay: 0.16 },
    { label: 'Available Keys', value: summary?.availableKeys ?? '—', icon: KeyRound, gradient: 'from-violet-500 to-purple-500', delay: 0.2 },
  ]

  return (
    <GlassCard className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 text-white shadow-md">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Inventory Management</p>
            <p className="text-xs text-muted-foreground">Stock monitoring, digital licenses & supplier sync</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => syncMut.mutate()} disabled={syncMut.isPending}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncMut.isPending ? 'animate-spin' : ''}`} /> Sync Now
          </Button>
          <Button size="sm" className="pb-gradient-brand" onClick={() => setView('inventory')}>
            <Settings2 className="mr-1.5 h-3.5 w-3.5" /> Manage
          </Button>
        </div>
      </div>

      {/* Mini summary stat cards */}
      {isLoading || !summary ? (
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted pb-shimmer" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
          {miniStats.map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: s.delay }}
              className="rounded-xl border border-border/60 bg-muted/20 p-3"
            >
              <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${s.gradient} text-white shadow`}>
                <s.icon className="h-4 w-4" />
              </div>
              <p className="text-lg font-bold pb-count leading-tight">{s.value}</p>
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{s.label}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Two-column: stock table + license keys */}
      <div className="grid grid-cols-1 gap-4 px-4 pb-4 lg:grid-cols-3">
        {/* Stock monitoring table */}
        <div className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Stock Monitoring</p>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name / SKU…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-[180px] pl-8 text-xs"
                />
              </div>
              <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
                <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="healthy">Healthy</SelectItem>
                  <SelectItem value="low">Low stock</SelectItem>
                  <SelectItem value="out">Out of stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/60">
            {isLoading ? (
              <div className="p-4"><TableSkeleton rows={5} cols={4} /></div>
            ) : filteredItems.length === 0 ? (
              <div className="p-6"><EmptyState icon={Boxes} title="No matching products" description="Try a different search or filter." /></div>
            ) : (
              <div className="max-h-[360px] overflow-y-auto pb-scroll">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="sticky top-0 z-10">
                    <tr className="border-b border-border bg-muted/80 backdrop-blur text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2.5 font-semibold">Product</th>
                      <th className="px-3 py-2.5 font-semibold">SKU</th>
                      <th className="px-3 py-2.5 font-semibold">Stock</th>
                      <th className="px-3 py-2.5 font-semibold">Value</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredItems.map((it) => {
                      const isOut = it.stock === 0
                      const isLow = it.stock > 0 && it.stock < 15
                      const isEditing = editId === it.id
                      return (
                        <tr key={it.id} className={`transition hover:bg-accent/40 ${isLow ? 'bg-amber-500/5' : ''} ${isOut ? 'bg-red-500/5' : ''}`}>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <p className="max-w-[200px] truncate font-medium">{it.name}</p>
                              {it.hasLicenseKeys && <KeyRound className="h-3 w-3 shrink-0 text-violet-500" />}
                            </div>
                            <p className="text-[10px] text-muted-foreground">{it.type}</p>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{it.sku}</td>
                          <td className="px-3 py-2.5">
                            {isEditing ? (
                              <Input
                                type="number"
                                value={editStock}
                                onChange={(e) => setEditStock(e.target.value)}
                                className="h-7 w-20 px-2 text-xs"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveEdit(it.id)
                                  if (e.key === 'Escape') cancelEdit()
                                }}
                              />
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className={`font-bold ${isOut ? 'text-red-500' : isLow ? 'text-amber-500' : 'text-emerald-500'}`}>{it.stock}</span>
                                {isLow && !isOut && <span className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-600">LOW</span>}
                                {isOut && <span className="rounded bg-red-500/15 px-1 text-[9px] font-semibold text-red-600">OUT</span>}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-semibold">{formatPKR(it.value)}</td>
                          <td className="px-3 py-2.5 text-right">
                            {isEditing ? (
                              <div className="flex justify-end gap-1">
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600" onClick={() => saveEdit(it.id)} disabled={adjustMut.isPending}>
                                  <Save className="h-3.5 w-3.5" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground" onClick={cancelEdit}>
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ) : (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => startEdit(it)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Showing {filteredItems.length} of {allItems.length} products · Low stock threshold: 15 units · Click ✎ to adjust stock inline
          </p>
        </div>

        {/* License keys panel */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">License Keys</p>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => generateKeysMut.mutate({ productId: 'bulk', count: 10 })} disabled={generateKeysMut.isPending}>
              <Plus className="mr-1 h-3 w-3" /> Generate
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-center">
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 pb-count">{availableKeys}</p>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Available</p>
            </div>
            <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-2.5 text-center">
              <p className="text-lg font-bold text-orange-600 dark:text-orange-400 pb-count">{assignedKeys}</p>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Assigned</p>
            </div>
            <div className="rounded-xl border border-slate-500/20 bg-slate-500/5 p-2.5 text-center">
              <p className="text-lg font-bold text-slate-600 dark:text-slate-300 pb-count">{usedKeys}</p>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Used</p>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20">
            <div className="border-b border-border/60 px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Recent Keys</p>
            </div>
            <div className="max-h-[230px] overflow-y-auto pb-scroll p-2">
              {keys.length === 0 ? (
                <div className="px-2 py-6 text-center">
                  <KeyRound className="mx-auto mb-1.5 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-xs text-muted-foreground">No license keys yet</p>
                  <p className="text-[10px] text-muted-foreground/70">Click Generate to add keys</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {keys.slice(0, 12).map((k) => (
                    <div key={k.id} className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/40 px-2 py-1.5">
                      <code className="flex-1 truncate font-mono text-[10px] text-muted-foreground">{maskKey(k.key)}</code>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                        k.status === 'available' ? 'bg-emerald-500/15 text-emerald-600' :
                        k.status === 'assigned' ? 'bg-orange-500/15 text-orange-600' :
                        k.status === 'used' ? 'bg-slate-500/15 text-slate-600' :
                        'bg-red-500/15 text-red-600'
                      }`}>{k.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setView('inventory')}>
            View all keys <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Supplier sync status strip */}
      <div className="border-t border-border/60 px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Plug className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="text-xs font-semibold">Supplier Sync Status</p>
          </div>
          <p className="text-[10px] text-muted-foreground">Auto-sync every 15 min</p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SUPPLIERS_STATUS.map((s) => {
            const active = s.status === 'active'
            return (
              <div key={s.id} className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}`}>
                  {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{s.name}</p>
                  <p className="text-[10px] text-muted-foreground">{s.items} items · {s.lastSync}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </GlassCard>
  )
}
