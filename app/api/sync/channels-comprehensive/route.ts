import { NextRequest, NextResponse } from 'next/server';
import { GaiaAPI } from '@/lib/gaia-api';
import { prisma } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    console.log('Starting comprehensive channel sync from Gaia API...');
    
    const gaiaAPI = new GaiaAPI();
    
            // Get all accounts from database
        const accounts = await prisma.account.findMany({
          select: { id: true, amgId: true, name: true }
        });
    
    console.log(`Found ${accounts.length} accounts to sync channels for`);
    
    let totalChannelsSynced = 0;
    let errors = 0;
    let accountsProcessed = 0;
    
    // Sync channels for each account
    for (const account of accounts) {
      try {
        accountsProcessed++;
        console.log(`[${accountsProcessed}/${accounts.length}] Syncing channels for account: ${account.amgId} (${account.name})`);
        
        // Fetch channels for this account from Gaia API
        const channels = await gaiaAPI.getAllChannels(account.amgId);
        
        console.log(`Found ${channels.length} channels for account ${account.amgId}`);
        
        // Process each channel
        for (const channel of channels) {
          try {
            // Upsert channel in database
            await prisma.channel.upsert({
              where: { channelId: channel.channel_id },
              update: {
                name: channel.name,
                channelType: channel.channel_type || null,
                genre: channel.genre || null,
                timezone: channel.timezone || null,
                startTime: channel.start_time || null,
                channelBrandName: channel.channel_brand_name || null,
                tags: channel.tags ? JSON.stringify(channel.tags) : null,
                state: channel.state || null,
                metadata: channel.metadata ? JSON.stringify(channel.metadata) : null,
              },
              create: {
                channelId: channel.channel_id,
                name: channel.name,
                accountId: account.id,
                channelType: channel.channel_type || null,
                genre: channel.genre || null,
                timezone: channel.timezone || null,
                startTime: channel.start_time || null,
                channelBrandName: channel.channel_brand_name || null,
                tags: channel.tags ? JSON.stringify(channel.tags) : null,
                state: channel.state || null,
                metadata: channel.metadata ? JSON.stringify(channel.metadata) : null,
              },
            });
            
            totalChannelsSynced++;
          } catch (channelError) {
            console.error(`Error syncing channel ${channel.channel_id}:`, channelError);
            errors++;
          }
        }
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (accountError) {
        console.error(`Error syncing channels for account ${account.amgId}:`, accountError);
        errors++;
      }
    }
    
    // Update sync record
    await prisma.dataSync.upsert({
      where: { id: '1' },
      update: {
        type: 'channels',
        lastSync: new Date(),
        status: 'success',
      },
      create: {
        id: '1',
        type: 'channels',
        lastSync: new Date(),
        status: 'success',
      },
    });
    
    console.log(`Comprehensive channel sync completed. Synced: ${totalChannelsSynced}, Errors: ${errors}, Accounts processed: ${accountsProcessed}`);
    
    return NextResponse.json({
      success: true,
      message: `Comprehensive channel sync completed`,
      synced: totalChannelsSynced,
      errors: errors,
      accountsProcessed: accountsProcessed,
    });
    
  } catch (error) {
    console.error('Error in comprehensive channel sync:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to sync channels comprehensively' },
      { status: 500 }
    );
  }
} 