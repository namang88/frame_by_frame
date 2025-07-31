import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export interface AccountSummary {
  amgId: string;
  name: string;
  domainName: string | null;
  channelCount: number;
  distributionCount: number;
  platformCount: number;
  ssaiCount: number;
}

export class DatabaseService {
  private accountSummariesCache: AccountSummary[] | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private isCacheValid(): boolean {
    return this.accountSummariesCache !== null && 
           (Date.now() - this.cacheTimestamp) < this.CACHE_DURATION;
  }

  private invalidateCache(): void {
    this.accountSummariesCache = null;
    this.cacheTimestamp = 0;
  }

  async syncAllData() {
    try {
      console.log('Starting comprehensive data sync...');
      
      // Sync accounts first
      await this.syncAccounts();
      console.log('Accounts synced');
      
      // Sync platforms
      await this.syncPlatforms();
      console.log('Platforms synced');
      
      // Sync channels from distributions
      await this.syncChannelsFromDistributions();
      console.log('Channels synced');
      
      // Sync distributions
      await this.syncDistributions();
      console.log('Distributions synced');
      
      // Sync SSAI
      await this.syncSSAI();
      console.log('SSAI synced');
      
      // Invalidate cache after sync
      this.invalidateCache();
      
      console.log('All data synced successfully');
    } catch (error) {
      console.error('Error in syncAllData:', error);
      throw error;
    }
  }

  async syncAccounts() {
    const { gaiaAPI } = await import('./gaia-api');
    const accounts = await gaiaAPI.getAllAccounts();
    
    for (const account of accounts) {
      // Extract domain name from deployments if available
      const domainName = account.deployments && account.deployments.length > 0 
        ? account.deployments[0].domain 
        : null;

      await prisma.account.upsert({
        where: { amgId: account.amg_id },
        update: {
          name: account.name,
          domainName: domainName,
        },
        create: {
          amgId: account.amg_id,
          name: account.name,
          domainName: domainName,
        },
      });
    }
    
    // Invalidate cache after accounts sync
    this.invalidateCache();
  }

  async syncChannelsFromDistributions() {
    const { gaiaAPI } = await import('./gaia-api');
    const distributions = await gaiaAPI.getAllDistributions();
    
    // Extract unique channel-account pairs from distributions
    const channelAccountMap = new Map<string, string>();
    
    for (const distribution of distributions) {
      const key = `${distribution.channel_id}-${distribution.platform_id}`;
      if (!channelAccountMap.has(key)) {
        // Try to find the account through the channel's platform relationship
        // First, check if we have a platform that owns this distribution
        const platform = await prisma.platform.findUnique({
          where: { platformId: distribution.platform_id },
          include: { account: true }
        });
        
        if (platform && platform.account) {
          channelAccountMap.set(key, platform.account.amgId);
        } else {
          // If platform doesn't have an account, try to find account through channel name pattern
          // Most channel IDs follow the pattern: amg{accountId}c{channelNumber}
          const channelIdMatch = distribution.channel_id.match(/^amg(\d+)c\d+$/);
          if (channelIdMatch) {
            const potentialAmgId = `amg${channelIdMatch[1]}`;
            const account = await prisma.account.findUnique({
              where: { amgId: potentialAmgId },
            });
            if (account) {
              channelAccountMap.set(key, potentialAmgId);
            }
          }
        }
      }
    }

    console.log(`Found ${channelAccountMap.size} unique channel-platform pairs`);

    // Create channels for each unique channel-account pair
    for (const [channelPlatformKey, amgId] of Array.from(channelAccountMap.entries())) {
      const channelId = channelPlatformKey.split('-')[0];
      
      const account = await prisma.account.findUnique({
        where: { amgId: amgId },
      });

      if (account) {
        await prisma.channel.upsert({
          where: { channelId: channelId },
          update: {
            name: `Channel ${channelId}`,
            accountId: account.id,
          },
          create: {
            channelId: channelId,
            name: `Channel ${channelId}`,
            accountId: account.id,
          },
        });
      }
    }
    
    console.log(`Channels sync completed: ${channelAccountMap.size} channels processed`);
  }

  async syncPlatforms() {
    const { gaiaAPI } = await import('./gaia-api');
    const platforms = await gaiaAPI.getAllPlatforms();
    
    for (const platform of platforms) {
      const account = await prisma.account.findUnique({
        where: { amgId: platform.amg_id },
      });

      if (account) {
        await prisma.platform.upsert({
          where: { platformId: platform.platform_id },
          update: {
            name: platform.name,
            accountId: account.id,
          },
          create: {
            platformId: platform.platform_id,
            name: platform.name,
            accountId: account.id,
          },
        });
      }
    }
  }

  async syncDistributions() {
    const { gaiaAPI } = await import('./gaia-api');
    const distributions = await gaiaAPI.getAllDistributions();
    
    for (const distribution of distributions) {
      const channel = await prisma.channel.findUnique({
        where: { channelId: distribution.channel_id },
      });

      const platform = await prisma.platform.findUnique({
        where: { platformId: distribution.platform_id },
      });

      if (channel && platform) {
        await prisma.distribution.upsert({
          where: { distributionId: distribution.distribution_id },
          update: {
            channelId: channel.id,
            platformId: platform.id,
          },
          create: {
            distributionId: distribution.distribution_id,
            channelId: channel.id,
            platformId: platform.id,
          },
        });
      }
    }
  }

  async syncSSAI() {
    const { gaiaAPI } = await import('./gaia-api');
    
    try {
      // Get all SSAI data
      console.log('Fetching SSAI data...');
      const ssaiList = await gaiaAPI.getAllSSAI();
      console.log(`Found ${ssaiList.length} SSAI records`);
      
      // Pre-fetch all channels, platforms, and distributions for better performance
      const channels = await prisma.channel.findMany();
      const platforms = await prisma.platform.findMany();
      const distributions = await prisma.distribution.findMany();
      
      // Create lookup maps
      const channelMap = new Map(channels.map((c: any) => [c.channelId, c.id]));
      const platformMap = new Map(platforms.map((p: any) => [p.platformId, p.id]));
      const distributionMap = new Map(distributions.map((d: any) => [d.distributionId, d.id]));
      
      console.log('Processing SSAI records in batches...');
      
      // Process in batches of 100
      const batchSize = 100;
      let processed = 0;
      let successCount = 0;
      
      for (let i = 0; i < ssaiList.length; i += batchSize) {
        const batch = ssaiList.slice(i, i + batchSize);
        
        // Use Promise.all for parallel processing within each batch
        const batchPromises = batch.map(async (ssai) => {
          try {
            const channelId = channelMap.get(ssai.channel_id);
            const platformId = platformMap.get(ssai.platform_id);
            const distributionId = ssai.distribution_id ? distributionMap.get(ssai.distribution_id) : null;

            if (channelId && platformId) {
              await prisma.sSAI.upsert({
                where: { ssaiId: ssai.ssai_id },
                update: {
                  channelId: channelId,
                  platformId: platformId,
                  distributionId: distributionId,
                },
                create: {
                  ssaiId: ssai.ssai_id,
                  channelId: channelId,
                  platformId: platformId,
                  distributionId: distributionId,
                },
              });
              return true;
            }
            return false;
          } catch (error) {
            console.error(`Error processing SSAI ${ssai.ssai_id}:`, error);
            return false;
          }
        });
        
        const results = await Promise.all(batchPromises);
        successCount += results.filter(Boolean).length;
        processed += batch.length;
        
        console.log(`Processed ${processed}/${ssaiList.length} SSAI records (${successCount} successful)`);
      }
      
      console.log(`SSAI sync completed: ${successCount}/${ssaiList.length} records processed successfully`);
      
    } catch (error) {
      console.error('Error in SSAI sync:', error);
      throw error;
    }
  }



  async getAccountSummaries(): Promise<AccountSummary[]> {
    if (this.isCacheValid()) {
      console.log('Returning cached account summaries.');
      return this.accountSummariesCache!;
    }

    const accounts = await prisma.account.findMany({
      include: {
        channels: {
          include: {
            distributions: {
              include: {
                ssai: true,
              },
            },
            ssai: true,
          },
        },
        platforms: true,
      },
    });

    const summaries = await Promise.all(accounts.map(async (account: any) => {
      const accountNumber = account.amgId.replace('amg', '');
      
      // Count channels using the exact same logic as the API route
      const directChannels = await prisma.channel.findMany({
        where: {
          account: {
            amgId: account.amgId,
          },
        },
        select: { channelId: true },
      });

      const patternChannels = await prisma.channel.findMany({
        where: {
          channelId: {
            startsWith: `amg${accountNumber}c`,
          },
        },
        select: { channelId: true },
      });

      // Combine and deduplicate like the API route does
      const uniqueChannels = new Set([
        ...directChannels.map((c: any) => c.channelId),
        ...patternChannels.map((c: any) => c.channelId)
      ]);
      const channelCount = uniqueChannels.size;

      // Count distributions using the exact same logic as the API route
      const directDistributions = await prisma.distribution.findMany({
        where: {
          channel: {
            account: {
              amgId: account.amgId,
            },
          },
        },
        select: { distributionId: true },
      });

      const patternDistributions = await prisma.distribution.findMany({
        where: {
          channel: {
            channelId: {
              startsWith: `amg${accountNumber}c`,
            },
          },
        },
        select: { distributionId: true },
      });

      // Combine and deduplicate
      const uniqueDistributions = new Set([
        ...directDistributions.map((d: any) => d.distributionId),
        ...patternDistributions.map((d: any) => d.distributionId)
      ]);
      const distributionCount = uniqueDistributions.size;

      // Count platforms (direct relationship)
      const platformCount = account.platforms.length;

      // Count SSAI using the exact same logic as the API route
      const directSSAI = await prisma.sSAI.findMany({
        where: {
          channel: {
            account: {
              amgId: account.amgId,
            },
          },
        },
        select: { ssaiId: true },
      });

      const patternSSAI = await prisma.sSAI.findMany({
        where: {
          channel: {
            channelId: {
              startsWith: `amg${accountNumber}c`,
            },
          },
        },
        select: { ssaiId: true },
      });

      // Combine and deduplicate
      const uniqueSSAI = new Set([
        ...directSSAI.map((s: any) => s.ssaiId),
        ...patternSSAI.map((s: any) => s.ssaiId)
      ]);
      const ssaiCount = uniqueSSAI.size;

      return {
        amgId: account.amgId,
        name: account.name,
        domainName: account.domainName,
        channelCount,
        distributionCount,
        platformCount,
        ssaiCount,
      };
    }));

    this.accountSummariesCache = summaries;
    this.cacheTimestamp = Date.now();
    return summaries;
  }
}

export const databaseService = new DatabaseService(); 