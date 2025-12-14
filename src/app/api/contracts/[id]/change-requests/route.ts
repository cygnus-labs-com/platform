import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { z } from 'zod';

const changeRequestSchema = z.object({
    section: z.string().min(1),
    requestedChange: z.string().min(1),
    reason: z.string().min(1),
});

const updateChangeRequestSchema = z.object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
    adminResponse: z.string().optional(),
});

// POST /api/contracts/[id]/change-requests - Create change request
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const data = changeRequestSchema.parse(body);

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

        const changeRequest = await prisma.contractChangeRequest.create({
            data: {
                section: data.section,
                requestedChange: data.requestedChange,
                reason: data.reason,
                contractId: params.id,
                requesterId: user.id,
                status: 'PENDING',
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json({ changeRequest });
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
