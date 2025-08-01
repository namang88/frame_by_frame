import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    console.log('Triggering comprehensive channel sync...');
    
    // Call the comprehensive sync endpoint
    const response = await fetch(`${request.nextUrl.origin}/api/sync/channels-comprehensive`, {
      method: 'POST',
    });
    
    const result = await response.json();
    
    return NextResponse.json({
      success: true,
      message: 'Channel sync triggered',
      result: result,
    });
    
  } catch (error) {
    console.error('Error triggering channel sync:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to trigger channel sync' },
      { status: 500 }
    );
  }
} 