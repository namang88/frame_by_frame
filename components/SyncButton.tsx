'use client';

import { useState } from 'react';
import { RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

export default function SyncButton() {
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncStatus('idle');

      const response = await fetch('/api/sync', {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        setSyncStatus('success');
        setLastSync(new Date().toLocaleString());
      } else {
        setSyncStatus('error');
      }
    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <button
        onClick={handleSync}
        disabled={syncing}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {syncing ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        {syncing ? 'Syncing...' : 'Sync Data'}
      </button>

      {lastSync && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>Last sync: {lastSync}</span>
          {syncStatus === 'success' && (
            <CheckCircle className="h-4 w-4 text-green-500" />
          )}
          {syncStatus === 'error' && (
            <AlertCircle className="h-4 w-4 text-red-500" />
          )}
        </div>
      )}
    </div>
  );
} 