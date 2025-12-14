import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { z } from 'zod';

const commentSchema = z.object({
    content: z.string().min(1),
    lineNumber: z.number().optional(),
    section: z.string().optional(),
});

// POST /api/contracts/[id]/comments - Create comment on contract
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const data = commentSchema.parse(body);

        // Verify access to contract
        const contract = await prisma.contract.findUnique({
            where: { id: params.id },
            select: { clientId: true },
        });

        if (!contract) {
            return NextResponse.json(
                { error: 'Contract not found' },
                { status: 404 }
            );
        }

        if (user.role !== 'ADMIN' && contract.clientId !== user.id) {
            return NextResponse.json(
                { error: 'Forbidden' },
                { status: 403 }
            );
        }

        const comment = await prisma.contractComment.create({
            data: {
                content: data.content,
                lineNumber: data.lineNumber,
                section: data.section,
                contractId: params.id,
                authorId: user.id,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        name: true,
                        role: true,
                    },
                },
            },
        });

        return NextResponse.json({ comment });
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
