import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    await databaseService.syncAccounts();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Accounts synced successfully' 
    });
  } catch (error) {
    console.error('Accounts sync error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync accounts' 
      },
      { status: 500 }
    );
  }
} 