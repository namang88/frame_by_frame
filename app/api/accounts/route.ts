import { NextRequest, NextResponse } from 'next/server';
import { databaseService } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search') || '';

    const accounts = await databaseService.getAccountSummaries();
    
    // Apply search filter
    let filteredAccounts = accounts;
    if (search) {
      filteredAccounts = accounts.filter(account =>
        account.name.toLowerCase().includes(search.toLowerCase()) ||
        account.amgId.toLowerCase().includes(search.toLowerCase()) ||
        (account.domainName && account.domainName.toLowerCase().includes(search.toLowerCase()))
      );
    }

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedAccounts = filteredAccounts.slice(startIndex, endIndex);

    return NextResponse.json({
      success: true,
      data: paginatedAccounts,
      pagination: {
        page,
        limit,
        total: filteredAccounts.length,
        totalPages: Math.ceil(filteredAccounts.length / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    );
  }
} 