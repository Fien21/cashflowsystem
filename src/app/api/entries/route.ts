import { NextResponse, connection } from 'next/server'
import { prisma } from '@/lib/prisma'
import { EntryCategory } from '@prisma/client'

const CATEGORIES = Object.values(EntryCategory)

// GET /api/entries?category=DONATION - list entries (optionally by category)
export async function GET(request: Request) {
  await connection()
  try {
    const category = new URL(request.url).searchParams.get('category')
    const where =
      category && CATEGORIES.includes(category as EntryCategory)
        ? { category: category as EntryCategory }
        : {}

    const entries = await prisma.entry.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    })
    return NextResponse.json(entries)
  } catch (error) {
    console.error('Error fetching entries:', error)
    return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 })
  }
}

// POST /api/entries - create an entry
export async function POST(request: Request) {
  try {
    const { category, amount, description, date } = await request.json()

    if (!CATEGORIES.includes(category)) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
    }
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })
    }

    const entry = await prisma.entry.create({
      data: {
        category,
        amount: value,
        description: description?.trim() || null,
        date: date ? new Date(date) : new Date(),
      },
    })
    return NextResponse.json(entry, { status: 201 })
  } catch (error) {
    console.error('Error creating entry:', error)
    return NextResponse.json({ error: 'Failed to create entry' }, { status: 500 })
  }
}
