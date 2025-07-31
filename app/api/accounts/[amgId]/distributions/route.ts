import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { amgId: string } }
) {
  try {
    // Find distributions through channels that belong to this account
    const distributions = await prisma.distribution.findMany({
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
            name: true,
          },
        },
        platform: {
          select: {
            platformId: true,
            name: true,
          },
        },
      },
    });

    // Also try to find distributions by channel ID pattern
    const accountNumber = params.amgId.replace('amg', '');
    const patternDistributions = await prisma.distribution.findMany({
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
            name: true,
          },
        },
        platform: {
          select: {
            platformId: true,
            name: true,
          },
        },
      },
    });

    // Combine and deduplicate
    const allDistributions = [...distributions, ...patternDistributions];
    const uniqueDistributions = new Map();
    
    for (const distribution of allDistributions) {
      uniqueDistributions.set(distribution.distributionId, {
        distribution_id: distribution.distributionId,
        channel_id: distribution.channel.channelId,
        platform_id: distribution.platform.platformId,
        channel_name: distribution.channel.name,
        platform_name: distribution.platform.name,
      });
    }

    const result = Array.from(uniqueDistributions.values());

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error fetching distributions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch distributions' },
      { status: 500 }
    );
  }
} 