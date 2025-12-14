import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { z } from 'zod';

const createTimeEntrySchema = z.object({
    date: z.string().transform(str => new Date(str)),
    hours: z.number().min(0.1).max(24),
    description: z.string().min(1),
    clientId: z.string(),
});

const updateTimeEntrySchema = z.object({
    date: z.string().transform(str => new Date(str)).optional(),
    hours: z.number().min(0.1).max(24).optional(),
    description: z.string().min(1).optional(),
});

// GET /api/time - List time entries
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const { searchParams } = new URL(request.url);
        const clientId = searchParams.get('clientId');

        let where: any = {};

        if (user.role === 'CLIENT') {
            where.clientId = user.id;
        } else if (clientId) {
            where.clientId = clientId;
        }

        const timeEntries = await prisma.timeEntry.findMany({
            where,
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
            orderBy: {
                date: 'desc',
            },
        });

        return NextResponse.json({ timeEntries });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: error instanceof Error && error.message === 'Unauthorized' ? 401 : 500 }
        );
    }
}

// POST /api/time - Create time entry (admin only)
export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request);
        const body = await request.json();
        const data = createTimeEntrySchema.parse(body);

        const timeEntry = await prisma.timeEntry.create({
            data: {
                date: data.date,
                hours: data.hours,
                description: data.description,
                clientId: data.clientId,
            },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        return NextResponse.json({ timeEntry });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            );
        }
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: error instanceof Error && error.message.includes('Forbidden') ? 403 : 500 }
        );
    }
}
