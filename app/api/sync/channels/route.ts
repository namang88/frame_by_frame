import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncChannelsFromDistributions();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Channels synced from distributions' 
    });
  } catch (error) {
    console.error('Channels sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync channels' 
      },
      { status: 500 }
    );
  }
} 