import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/transactions - Fetch all transactions
export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({
      include: {
        account: true,
        category: true,
      },
      orderBy: {
        date: 'desc',
      },
    })
    return NextResponse.json(transactions)
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
  }
}

// POST /api/transactions - Create a new transaction
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { amount, type, description, accountId, categoryId, userId } = body

    const transaction = await prisma.transaction.create({
      data: {
        amount,
        type,
        description,
        accountId,
        categoryId,
        userId,
      },
      include: {
        account: true,
        category: true,
      },
    })

    return NextResponse.json(transaction, { status: 201 })
  } catch (error) {
    console.error('Error creating transaction:', error)
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 })
  }
}
