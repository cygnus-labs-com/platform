import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { z } from 'zod';

const updateTimeEntrySchema = z.object({
    date: z.string().transform(str => new Date(str)).optional(),
    hours: z.number().min(0.1).max(24).optional(),
    description: z.string().min(1).optional(),
});

// PATCH /api/time/[id] - Update time entry (admin only)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        await requireAdmin(request);
        const body = await request.json();
        const data = updateTimeEntrySchema.parse(body);

        const timeEntry = await prisma.timeEntry.update({
            where: { id: params.id },
            data,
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
            { status: 500 }
        );
    }
}

// DELETE /api/time/[id] - Delete time entry (admin only)
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        await requireAdmin(request);

        await prisma.timeEntry.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: 500 }
        );
    }
}
