import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { z } from 'zod';

const commentSchema = z.object({
    content: z.string().min(1),
    lineNumber: z.number().optional(),
    section: z.string().optional(),
});

// GET /api/documents/[id]/comments - Get document comments
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);

        // Verify access to document
        const document = await prisma.document.findUnique({
            where: { id: params.id },
            select: { clientId: true },
        });

        if (!document) {
            return NextResponse.json(
                { error: 'Document not found' },
                { status: 404 }
            );
        }

        if (user.role !== 'ADMIN' && document.clientId !== user.id) {
            return NextResponse.json(
                { error: 'Forbidden' },
                { status: 403 }
            );
        }

        const comments = await prisma.documentComment.findMany({
            where: { documentId: params.id },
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
        });

        return NextResponse.json({ comments });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: 500 }
        );
    }
}

// POST /api/documents/[id]/comments - Create comment
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const data = commentSchema.parse(body);

        // Verify access to document
        const document = await prisma.document.findUnique({
            where: { id: params.id },
            select: { clientId: true },
        });

        if (!document) {
            return NextResponse.json(
                { error: 'Document not found' },
                { status: 404 }
            );
        }

        if (user.role !== 'ADMIN' && document.clientId !== user.id) {
            return NextResponse.json(
                { error: 'Forbidden' },
                { status: 403 }
            );
        }

        const comment = await prisma.documentComment.create({
            data: {
                content: data.content,
                lineNumber: data.lineNumber,
                section: data.section,
                documentId: params.id,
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
