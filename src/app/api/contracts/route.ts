import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { z } from 'zod';

const createContractSchema = z.object({
    title: z.string().min(1),
    content: z.string().min(1),
    clientId: z.string(),
});

// GET /api/contracts - List all contracts
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        const where = user.role === 'ADMIN' ? {} : { clientId: user.id };

        const contracts = await prisma.contract.findMany({
            where,
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                signatures: {
                    select: {
                        id: true,
                        signedAt: true,
                        accepted: true,
                    },
                },
                _count: {
                    select: {
                        comments: true,
                        changeRequests: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return NextResponse.json({ contracts });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: error instanceof Error && error.message === 'Unauthorized' ? 401 : 500 }
        );
    }
}

// POST /api/contracts - Create new contract (admin only)
export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request);
        const body = await request.json();
        const data = createContractSchema.parse(body);

        const contract = await prisma.contract.create({
            data: {
                title: data.title,
                content: data.content,
                clientId: data.clientId,
                status: 'DRAFT',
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

        // Create initial version
        await prisma.contractVersion.create({
            data: {
                contractId: contract.id,
                version: 1,
                content: data.content,
                changes: 'Initial version',
            },
        });

        return NextResponse.json({ contract });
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
