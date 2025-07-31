import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncAllData();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Data synced successfully' 
    });
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync data' 
      },
      { status: 500 }
    );
  }
} 