import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { syncRepository } from '@/lib/git-sync';

export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        await requireAdmin(request);

        const result = await syncRepository(params.id);

        return NextResponse.json({
            success: true,
            ...result,
        });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Sync failed' },
            { status: 500 }
        );
    }
}
