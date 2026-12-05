import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/accounts - List all accounts
export async function GET() {
  try {
    const accounts = await prisma.account.findMany({
      include: {
        _count: {
          select: { transactions: true },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    })
    return NextResponse.json(accounts)
  } catch (error) {
    console.error('Error fetching accounts:', error)
    return NextResponse.json({ error: 'Failed to fetch accounts' }, { status: 500 })
  }
}

// POST /api/accounts - Create an account
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, type, balance, currency, userId } = body

    const account = await prisma.account.create({
      data: {
        name,
        type,
        balance,
        currency: currency || 'PHP',
        userId,
      },
    })

    return NextResponse.json(account, { status: 201 })
  } catch (error) {
    console.error('Error creating account:', error)
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 })
  }
}
