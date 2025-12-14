import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { z } from 'zod';

const updateContractSchema = z.object({
    title: z.string().optional(),
    content: z.string().optional(),
    status: z.enum(['DRAFT', 'PENDING', 'SIGNED', 'REJECTED']).optional(),
});

// GET /api/contracts/[id] - Get single contract
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);

        const contract = await prisma.contract.findUnique({
            where: { id: params.id },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                versions: {
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
                comments: {
                    include: {
                        author: {
                            select: {
                                id: true,
                                name: true,
                                role: true,
                            },
                        },
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
                signatures: {
                    include: {
                        signer: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                    orderBy: {
                        signedAt: 'desc',
                    },
                },
                changeRequests: {
                    include: {
                        requester: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
            },
        });

        if (!contract) {
            return NextResponse.json(
                { error: 'Contract not found' },
                { status: 404 }
            );
        }

        // Check access
        if (user.role !== 'ADMIN' && contract.clientId !== user.id) {
            return NextResponse.json(
                { error: 'Forbidden' },
                { status: 403 }
            );
        }

        return NextResponse.json({ contract });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: 500 }
        );
    }
}

// PATCH /api/contracts/[id] - Update contract (admin only)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAdmin(request);
        const body = await request.json();
        const data = updateContractSchema.parse(body);

        const contract = await prisma.contract.findUnique({
            where: { id: params.id },
        });

        if (!contract) {
            return NextResponse.json(
                { error: 'Contract not found' },
                { status: 404 }
            );
        }

        // If content changed, create new version
        if (data.content && data.content !== contract.content) {
            const newVersion = contract.version + 1;

            await prisma.contractVersion.create({
                data: {
                    contractId: contract.id,
                    version: newVersion,
                    content: data.content,
                    changes: 'Updated by admin',
                },
            });

            data.content = data.content;
        }

        const updated = await prisma.contract.update({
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

        return NextResponse.json({ contract: updated });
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
