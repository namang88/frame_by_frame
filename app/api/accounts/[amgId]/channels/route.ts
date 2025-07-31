import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { amgId: string } }
) {
  try {
    // First, try to fetch all channels from Gaia API for this account
    const response = await fetch(`https://api.nandi.iota.amagi.tv/aihack/channels`, {
      headers: {
        'apikey': process.env.GAIA_API_TOKEN!,
        'x-team-id': process.env.GAIA_TEAM_HEADER!,
        'x-account-id': params.amgId,
      },
    });

    if (response.ok) {
      const apiData = await response.json();
      const channels = apiData.result || [];
      
      // Enhance each channel with database information
      const enhancedChannels = await Promise.all(
        channels.map(async (channel: any) => {
          return await enhanceChannelWithDatabaseData(channel);
        })
      );

      return NextResponse.json({
        success: true,
        data: enhancedChannels,
      });
    }

    // Fallback to database-based approach if API fails
    console.log('Gaia API failed, falling back to database approach...');
    
    // Find channels through distributions that belong to this account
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
      },
    });

    // Extract unique channels
    const uniqueChannels = new Map();
    for (const distribution of distributions) {
      if (distribution.channel) {
        uniqueChannels.set(distribution.channel.channelId, {
          channel_id: distribution.channel.channelId,
          name: distribution.channel.name,
          amg_id: params.amgId,
        });
      }
    }

    // Also try to find channels by ID pattern (amg{accountId}c{channelNumber})
    const accountNumber = params.amgId.replace('amg', '');
    const patternChannels = await prisma.channel.findMany({
      where: {
        channelId: {
          startsWith: `amg${accountNumber}c`,
        },
      },
      select: {
        channelId: true,
        name: true,
      },
    });

    // Add pattern-based channels
    for (const channel of patternChannels) {
      uniqueChannels.set(channel.channelId, {
        channel_id: channel.channelId,
        name: channel.name,
        amg_id: params.amgId,
      });
    }

    const channelIds = Array.from(uniqueChannels.values());

    // Enhance channel information with database data
    const enhancedChannels = await Promise.all(
      channelIds.map(async (channel) => {
        return await enhanceChannelWithDatabaseData(channel);
      })
    );

    return NextResponse.json({
      success: true,
      data: enhancedChannels,
    });
  } catch (error) {
    console.error('Error fetching channels:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch channels' },
      { status: 500 }
    );
  }
}

// Helper function to enhance channel data with database information
async function enhanceChannelWithDatabaseData(channel: any) {
  try {
    console.log(`Looking up channel ${channel.channel_id} in database...`);
    
    // First, find the channel in our database to get its internal ID
    const channelRecord = await prisma.channel.findUnique({
      where: {
        channelId: channel.channel_id,
      },
    });

    if (!channelRecord) {
      console.log(`Channel ${channel.channel_id} not found in database, using API data only`);
      // Return the original channel data from API with some defaults
      return {
        ...channel,
        distributions_count: 0,
        ssai_count: 0,
        platforms_count: 0,
        state: channel.metadata?.state || 'active',
        created_at: channel.metadata?.created_at || new Date().toISOString(),
        updated_at: channel.metadata?.updated_at || new Date().toISOString(),
        metadata: {
          ...channel.metadata,
          source: 'gaia_api',
          database_linked: false,
        },
      };
    }

    console.log(`Found channel ${channel.channel_id} with internal ID ${channelRecord.id}`);

    // Get distribution count for this channel using the internal ID
    const distributionCount = await prisma.distribution.count({
      where: {
        channelId: channelRecord.id,
      },
    });

    // Get SSAI count for this channel using the internal ID
    const ssaiCount = await prisma.sSAI.count({
      where: {
        channelId: channelRecord.id,
      },
    });

    // Get platform count for this channel (through distributions)
    const platformCount = await prisma.distribution.groupBy({
      by: ['platformId'],
      where: {
        channelId: channelRecord.id,
      },
    }).then((groups: any[]) => groups.length);

    console.log(`Channel ${channel.channel_id} has ${distributionCount} distributions, ${ssaiCount} SSAI, ${platformCount} platforms`);

    return {
      ...channel,
      distributions_count: distributionCount,
      ssai_count: ssaiCount,
      platforms_count: platformCount,
      state: channel.metadata?.state || 'active',
      created_at: channel.metadata?.created_at || channelRecord.createdAt.toISOString(),
      updated_at: channel.metadata?.updated_at || channelRecord.updatedAt.toISOString(),
      metadata: {
        ...channel.metadata,
        total_distributions: distributionCount,
        total_ssai: ssaiCount,
        total_platforms: platformCount,
        internal_id: channelRecord.id,
        source: 'gaia_api_with_database',
        database_linked: true,
      },
    };
  } catch (error) {
    console.error(`Error enhancing channel data for ${channel.channel_id}:`, error);
    // Return the original channel data with error information
    return {
      ...channel,
      distributions_count: 0,
      ssai_count: 0,
      platforms_count: 0,
      state: channel.metadata?.state || 'error',
      created_at: channel.metadata?.created_at || new Date().toISOString(),
      updated_at: channel.metadata?.updated_at || new Date().toISOString(),
      metadata: {
        ...channel.metadata,
        error: 'Failed to enhance channel data',
        channel_id: channel.channel_id,
        source: 'gaia_api_with_error',
      },
    };
  }
} 