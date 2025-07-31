import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncDistributions();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Distributions synced successfully' 
    });
  } catch (error) {
    console.error('Distributions sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync distributions' 
      },
      { status: 500 }
    );
  }
} 