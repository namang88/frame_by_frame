import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { amgId: string } }
) {
  try {
    // Find SSAI through channels that belong to this account
    const ssai = await prisma.sSAI.findMany({
      where: {
        channel: {
          account: {
            amgId: params.amgId,
          },
        },
      },
      include: {
        channel: {
          select: {
            channelId: true,
          },
        },
        platform: {
          select: {
            platformId: true,
            name: true,
          },
        },
        distribution: {
          select: {
            distributionId: true,
          },
        },
      },
    });

    // Also try to find SSAI by channel ID pattern
    const accountNumber = params.amgId.replace('amg', '');
    const patternSSAI = await prisma.sSAI.findMany({
      where: {
        channel: {
          channelId: {
            startsWith: `amg${accountNumber}c`,
          },
        },
      },
      include: {
        channel: {
          select: {
            channelId: true,
          },
        },
        platform: {
          select: {
            platformId: true,
            name: true,
          },
        },
        distribution: {
          select: {
            distributionId: true,
          },
        },
      },
    });

    // Combine and deduplicate
    const allSSAI = [...ssai, ...patternSSAI];
    const uniqueSSAI = new Map();
    
    for (const ssaiItem of allSSAI) {
      uniqueSSAI.set(ssaiItem.ssaiId, {
        ssai_id: ssaiItem.ssaiId,
        channel_id: ssaiItem.channel.channelId,
        platform_id: ssaiItem.platform.platformId,
        platform_name: ssaiItem.platform.name,
        distribution_id: ssaiItem.distribution?.distributionId,
      });
    }

    const result = Array.from(uniqueSSAI.values());

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error fetching SSAI:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch SSAI' },
      { status: 500 }
    );
  }
} 