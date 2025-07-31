import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncPlatforms();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Platforms synced successfully' 
    });
  } catch (error) {
    console.error('Platforms sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync platforms' 
      },
      { status: 500 }
    );
  }
} 