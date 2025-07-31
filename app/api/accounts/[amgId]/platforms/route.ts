import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { amgId: string } }
) {
  try {
    const platforms = await prisma.platform.findMany({
      where: {
        account: {
          amgId: params.amgId,
        },
      },
      select: {
        platformId: true,
        name: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: platforms.map(platform => ({
        platform_id: platform.platformId,
        name: platform.name,
        amg_id: params.amgId,
      })),
    });
  } catch (error) {
    console.error('Error fetching platforms:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch platforms' },
      { status: 500 }
    );
  }
} 