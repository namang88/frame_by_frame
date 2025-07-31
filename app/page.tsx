import { Suspense } from 'react';
import AccountDashboard from '@/components/AccountDashboard';
import SyncButton from '@/components/SyncButton';
import { cn } from '@/lib/utils';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Amagi Gaia Dashboard
          </h1>
          <p className="text-gray-600">
            Account management and analytics for Amagi Gaia platform
          </p>
        </div>

        <div className="mb-6">
          <SyncButton />
        </div>

        <div className="bg-white rounded-lg shadow-sm border">
          <Suspense fallback={
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading accounts...</p>
            </div>
          }>
            <AccountDashboard />
          </Suspense>
        </div>
      </div>
    </div>
  );
} 