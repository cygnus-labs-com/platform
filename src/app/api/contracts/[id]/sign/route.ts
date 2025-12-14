import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// POST /api/contracts/[id]/sign - Sign/accept contract
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth(request);

        const contract = await prisma.contract.findUnique({
            where: { id: params.id },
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

        // Check if already signed
        const existingSignature = await prisma.contractSignature.findFirst({
            where: {
                contractId: params.id,
                signerId: user.id,
            },
        });

        if (existingSignature) {
            return NextResponse.json(
                { error: 'Contract already signed' },
                { status: 400 }
            );
        }

        // Create signature
        const signature = await prisma.contractSignature.create({
            data: {
                contractId: params.id,
                signerId: user.id,
                ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
                userAgent: request.headers.get('user-agent') || 'unknown',
                accepted: true,
            },
        });

        // Update contract status
        await prisma.contract.update({
            where: { id: params.id },
            data: { status: 'SIGNED' },
        });

        return NextResponse.json({ signature });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal server error' },
            { status: 500 }
        );
    }
}
