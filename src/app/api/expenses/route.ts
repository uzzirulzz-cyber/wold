import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/expenses?category=Rent — list expenses
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category') || ''
  const where: any = {}
  if (category) where.category = category
  const expenses = await db.expense.findMany({ where, orderBy: { date: 'desc' } })

  // Summary by category
  const summary: Record<string, number> = {}
  for (const e of expenses) {
    summary[e.category] = (summary[e.category] || 0) + e.amount
  }
  const total = expenses.reduce((s, e) => s + e.amount, 0)

  return NextResponse.json({ expenses, summary, total })
}

// POST /api/expenses — create a new expense
export async function POST(req: NextRequest) {
  try {
    const { category, description, amount, date, recurring } = await req.json()
    if (!category || !description || !amount) {
      return NextResponse.json({ error: 'Category, description, and amount are required' }, { status: 400 })
    }
    const expense = await db.expense.create({
      data: {
        category,
        description,
        amount: Number(amount),
        date: date ? new Date(date) : new Date(),
        recurring: recurring || 'one-time',
      },
    })
    await db.auditLog.create({ data: { action: 'expense.create', module: 'Finance', user: 'Admin', details: `Added expense: ${category} - ${description} (Rs ${amount})` } })
    return NextResponse.json({ expense })
  } catch (e) {
    console.error('[expenses.post]', e)
    return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 })
  }
}
