import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncSSAI();
    
    return NextResponse.json({ 
      success: true, 
      message: 'SSAI synced successfully' 
    });
  } catch (error) {
    console.error('SSAI sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync SSAI' 
      },
      { status: 500 }
    );
  }
} 