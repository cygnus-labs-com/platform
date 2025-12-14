import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { encryptSSHKey } from '@/lib/encryption';
import { z } from 'zod';

const createRepoSchema = z.object({
    name: z.string().min(1),
    gitUrl: z.string().url(),
    branch: z.string().default('main'),
    sshPrivateKey: z.string().optional(),
    clientId: z.string(),
});

// GET /api/repositories - List all repositories
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        const where = user.role === 'ADMIN' ? {} : { clientId: user.id };

        const repositories = await prisma.repository.findMany({
            where,
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                _count: {
                    select: {
                        documents: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return NextResponse.json({ repositories });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: error instanceof Error && error.message === 'Unauthorized' ? 401 : 500 }
        );
    }
}

// POST /api/repositories - Create new repository (admin only)
export async function POST(request: NextRequest) {
    try {
        const user = await requireAdmin(request);
        const body = await request.json();
        const data = createRepoSchema.parse(body);

        // Encrypt SSH key if provided
        const encryptedKey = data.sshPrivateKey
            ? encryptSSHKey(data.sshPrivateKey)
            : null;

        const repository = await prisma.repository.create({
            data: {
                name: data.name,
                gitUrl: data.gitUrl,
                branch: data.branch,
                sshPrivateKey: encryptedKey,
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

        return NextResponse.json({ repository });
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
