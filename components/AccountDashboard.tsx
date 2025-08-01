'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, Download, RefreshCw } from 'lucide-react';
import AccountTable from './AccountTable';
import AccountDetailPanel from './AccountDetailPanel';
import { AccountSummary } from '@/lib/database';

export default function AccountDashboard() {
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState<AccountSummary | null>(null);

  const fetchAccounts = async (pageNum: number = 1, searchTerm: string = '') => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '50',
        ...(searchTerm && { search: searchTerm }),
      });

      const response = await fetch(`/api/accounts?${params}`);
      const data = await response.json();

      if (data.success !== false) {
        setAccounts(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotalCount(data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    fetchAccounts(1, value);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchAccounts(newPage, search);
  };

  const handleRowClick = (account: AccountSummary) => {
    setSelectedAccount(account);
  };

  const handleCloseDetailPanel = () => {
    setSelectedAccount(null);
  };

  const exportData = () => {
    const csvContent = [
      ['AMG ID', 'Account Name', 'Domain Name', 'Channels', 'Distributions', 'Platforms', 'SSAI'],
      ...accounts.map(account => [
        account.amgId,
        account.name,
        account.domainName || '',
        account.channelCount.toString(),
        account.distributionCount.toString(),
        account.platformCount.toString(),
        account.ssaiCount.toString(),
      ]),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amagi-accounts-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="relative">
      {/* Detail Panel */}
      {selectedAccount && (
        <AccountDetailPanel 
          account={selectedAccount} 
          onClose={handleCloseDetailPanel} 
        />
      )}

      {/* Main Content */}
      <div className={`p-6 transition-all duration-300 ${selectedAccount ? 'mr-[500px]' : ''}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Accounts Overview</h2>
            <p className="text-sm text-gray-600">
              Showing {accounts.length} of {totalCount} accounts
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={exportData}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={async () => {
                try {
                  const response = await fetch('/api/test-sync', { method: 'POST' });
                  const result = await response.json();
                  if (result.success) {
                    alert('Channel sync started! Check console for progress.');
                  } else {
                    alert('Failed to start channel sync: ' + result.error);
                  }
                } catch (error) {
                  alert('Error starting channel sync: ' + error);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <RefreshCw className="h-4 w-4" />
              Sync Channels (One-time)
            </button>
          </div>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search accounts by name, AMG ID, or domain..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading accounts...</p>
          </div>
        ) : (
          <>
            <AccountTable accounts={accounts} onRowClick={handleRowClick} />
            
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center">
                <nav className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <span className="px-3 py-2 text-sm text-gray-700">
                    Page {page} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </nav>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
} 