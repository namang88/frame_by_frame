import { AccountSummary } from '@/lib/database';
import { X, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';

interface AccountDetailPanelProps {
  account: AccountSummary | null;
  onClose: () => void;
}

interface DetailedAccount {
  amg_id: string;
  name: string;
  primary_email_id?: string;
  actual_amg_id?: string;
  order_id?: string;
  auth_org_id?: string;
  deployments?: Array<{
    cloud: string;
    deployment_id: string;
    domain: string;
    login_uri: string;
    logout_uri: string;
    name: string;
    primary_email_id: string;
    region: string;
    service: string;
    zone: string;
    products_subscribed: string[];
    external_ids: string;
    auth_product_id: string;
  }>;
  descriptions?: Array<{
    short: string;
    long: string;
    language: string;
  }>;
  logos?: Array<Record<string, any>>;
  connections?: string[];
  tags?: Record<string, any>;
  metadata?: {
    created_at: string;
    updated_at: string;
    deleted_at?: string;
    state: string;
  };
}

interface Channel {
  channel_id: string;
  name: string;
  amg_id: string;
  // Additional fields that might come from detailed API
  description?: string;
  state?: string;
  created_at?: string;
  updated_at?: string;
  metadata?: any;
  distributions_count?: number;
  ssai_count?: number;
  // Additional fields from Gaia API
  channel_type?: string;
  genre?: string;
  timezone?: string;
  tags?: Record<string, any>;
  start_time?: string;
  channel_brand_name?: string;
}

interface Distribution {
  distribution_id: string;
  channel_id: string;
  platform_id: string;
  amg_id: string;
  // Additional fields for enhanced display
  platform_name?: string;
  channel_name?: string;
  // Additional fields from Gaia API
  configuration?: {
    channel_brand_name_on_platform?: string;
  };
  distribution_type?: string;
  cdn_fee_owner?: string;
  geo_whitelist?: string[];
  setup_id?: string;
  monetized_url?: string;
  non_monetized_url?: string;
  state?: string;
  status?: string;
  error_message?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;
}

interface Platform {
  platform_id: string;
  name: string;
  amg_id: string;
}

interface SSAI {
  ssai_id: string;
  channel_id: string;
  platform_id: string;
  platform_name?: string;
  distribution_id?: string;
}

type DetailView = 'overview' | 'channels' | 'distributions' | 'platforms' | 'ssai';

export default function AccountDetailPanel({ account, onClose }: AccountDetailPanelProps) {
  const [detailedAccount, setDetailedAccount] = useState<DetailedAccount | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [ssai, setSSAI] = useState<SSAI[]>([]);
  const [currentView, setCurrentView] = useState<DetailView>('overview');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (account) {
      fetchDetailedAccountData();
    }
  }, [account]);

  const fetchDetailedAccountData = async () => {
    if (!account) return;
    
    setLoading(true);
    try {
      // Fetch detailed account data from the correct Gaia API endpoint
      const response = await fetch(`https://api.nandi.iota.amagi.tv/aihack/accounts/${account.amgId}`, {
        headers: {
          'apikey': process.env.NEXT_PUBLIC_GAIA_API_TOKEN || '',
          'x-team-id': process.env.NEXT_PUBLIC_GAIA_TEAM_HEADER || '',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDetailedAccount(data);
      } else {
        console.error(`Failed to fetch account details: ${response.status}`);
        // Fallback to basic data
        setDetailedAccount({
          amg_id: account.amgId,
          name: account.name,
          deployments: account.domainName ? [{
            cloud: 'aws',
            deployment_id: 'default',
            domain: account.domainName,
            login_uri: '',
            logout_uri: '',
            name: account.name,
            primary_email_id: '',
            region: 'us-east-1',
            service: 'default',
            zone: 'default',
            products_subscribed: [],
            external_ids: '',
            auth_product_id: '',
          }] : undefined,
          metadata: {
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            state: 'provisioned',
          },
        });
      }
    } catch (error) {
      console.error('Error fetching detailed account data:', error);
      // Fallback to basic data
      setDetailedAccount({
        amg_id: account.amgId,
        name: account.name,
        deployments: account.domainName ? [{
          cloud: 'aws',
          deployment_id: 'default',
          domain: account.domainName,
          login_uri: '',
          logout_uri: '',
          name: account.name,
          primary_email_id: '',
          region: 'us-east-1',
          service: 'default',
          zone: 'default',
          products_subscribed: [],
          external_ids: '',
          auth_product_id: '',
        }] : undefined,
        metadata: {
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          state: 'provisioned',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchEntityData = async (entityType: 'channels' | 'distributions' | 'platforms' | 'ssai') => {
    if (!account) return;
    
    setLoading(true);
    try {
      const response = await fetch(`/api/accounts/${account.amgId}/${entityType}`);
      
      if (response.ok) {
        const data = await response.json();
        
        switch (entityType) {
          case 'channels':
            setChannels(data.data || []);
            break;
          case 'distributions':
            setDistributions(data.data || []);
            break;
          case 'platforms':
            setPlatforms(data.data || []);
            break;
          case 'ssai':
            setSSAI(data.data || []);
            break;
        }
      } else {
        console.error(`Failed to fetch ${entityType}: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.error(`Error fetching ${entityType}:`, error);
    } finally {
      setLoading(false);
    }
  };

  const handleMetricClick = (view: DetailView) => {
    setCurrentView(view);
    if (view !== 'overview') {
      const entityType = view as 'channels' | 'distributions' | 'platforms' | 'ssai';
      fetchEntityData(entityType);
    }
  };

  if (!account) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-[500px] bg-white shadow-xl border-l border-gray-200 z-50 overflow-y-auto">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Account Details</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div className="mb-6">
          <nav className="flex space-x-1">
            <button
              onClick={() => setCurrentView('overview')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                currentView === 'overview'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => handleMetricClick('channels')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                currentView === 'channels'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Channels
            </button>
            <button
              onClick={() => handleMetricClick('distributions')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                currentView === 'distributions'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Distributions
            </button>
            <button
              onClick={() => handleMetricClick('platforms')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                currentView === 'platforms'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Platforms
            </button>
            <button
              onClick={() => handleMetricClick('ssai')}
              className={`px-3 py-2 text-sm font-medium rounded-md ${
                currentView === 'ssai'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              SSAI
            </button>
          </nav>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        ) : (
          <>
            {currentView === 'overview' && (
              <div className="space-y-6">
                {/* Basic Info */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-500">AMG ID</label>
                      <p className="mt-1 text-sm text-gray-900 font-mono">{account.amgId}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500">Account Name</label>
                      <p className="mt-1 text-sm text-gray-900">{account.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500">Domain Name</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {account.domainName || <span className="text-gray-400">Not specified</span>}
                      </p>
                    </div>
                    {detailedAccount?.metadata && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Created At</label>
                          <p className="mt-1 text-sm text-gray-900">
                            {new Date(detailedAccount.metadata.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Updated At</label>
                          <p className="mt-1 text-sm text-gray-900">
                            {new Date(detailedAccount.metadata.updated_at).toLocaleDateString()}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Clickable Metrics */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Metrics</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => handleMetricClick('channels')}
                      className="bg-blue-50 p-4 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-blue-600">{account.channelCount}</div>
                          <div className="text-sm text-blue-700">Channels</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-blue-600" />
                      </div>
                    </button>
                    <button
                      onClick={() => handleMetricClick('distributions')}
                      className="bg-green-50 p-4 rounded-lg hover:bg-green-100 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-green-600">{account.distributionCount}</div>
                          <div className="text-sm text-green-700">Distributions</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-green-600" />
                      </div>
                    </button>
                    <button
                      onClick={() => handleMetricClick('platforms')}
                      className="bg-purple-50 p-4 rounded-lg hover:bg-purple-100 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-purple-600">{account.platformCount}</div>
                          <div className="text-sm text-purple-700">Platforms</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-purple-600" />
                      </div>
                    </button>
                    <button
                      onClick={() => handleMetricClick('ssai')}
                      className="bg-orange-50 p-4 rounded-lg hover:bg-orange-100 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-orange-600">{account.ssaiCount}</div>
                          <div className="text-sm text-orange-700">SSAI</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-orange-600" />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Additional Account Details */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Details</h3>
                  <div className="space-y-3">
                    {detailedAccount?.order_id && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500">Order ID</label>
                        <p className="mt-1 text-sm text-gray-900 font-mono">{detailedAccount.order_id}</p>
                      </div>
                    )}
                    
                    {detailedAccount?.tags && Object.keys(detailedAccount.tags).length > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500">Tags</label>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {Object.entries(detailedAccount.tags).map(([key, value]) => (
                            <span key={key} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {key}: {String(value)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {detailedAccount?.metadata?.state && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500">State</label>
                        <span className={`mt-1 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          detailedAccount.metadata.state === 'active' ? 'bg-green-100 text-green-800' :
                          detailedAccount.metadata.state === 'inactive' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {detailedAccount.metadata.state}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Descriptions */}
                {detailedAccount?.descriptions && detailedAccount.descriptions.length > 0 && (
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Descriptions</h3>
                    <div className="space-y-3">
                      {detailedAccount.descriptions.map((desc, index) => (
                        <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                          <div className="mb-2">
                            <label className="block text-sm font-medium text-gray-500">Language</label>
                            <p className="mt-1 text-sm text-gray-900 font-mono">{desc.language}</p>
                          </div>
                          <div className="mb-2">
                            <label className="block text-sm font-medium text-gray-500">Short Description</label>
                            <p className="mt-1 text-sm text-gray-900">{desc.short}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-500">Long Description</label>
                            <p className="mt-1 text-sm text-gray-900">{desc.long}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Channels View */}
            {currentView === 'channels' && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Channels ({channels.length})</h3>
                <div className="space-y-3">
                  {channels.map((channel) => (
                    <div key={channel.channel_id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium text-sm text-gray-900 mb-1">{channel.name}</div>
                          <div className="text-xs text-gray-500 font-mono mb-2">{channel.channel_id}</div>
                          
                          {/* Additional channel details */}
                          {channel.description && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Description:</span> {channel.description}
                            </div>
                          )}
                          
                          {channel.state && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">State:</span> 
                              <span className={`ml-1 px-2 py-0.5 rounded-full text-xs ${
                                channel.state === 'active' ? 'bg-green-100 text-green-800' :
                                channel.state === 'inactive' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {channel.state}
                              </span>
                            </div>
                          )}
                          
                          {channel.created_at && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Created:</span> {new Date(channel.created_at).toLocaleDateString()}
                            </div>
                          )}
                          
                          {channel.updated_at && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Updated:</span> {new Date(channel.updated_at).toLocaleDateString()}
                            </div>
                          )}
                          
                          {channel.channel_type && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Type:</span> {channel.channel_type}
                            </div>
                          )}
                          
                          {channel.genre && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Genre:</span> {channel.genre}
                            </div>
                          )}
                          
                          {channel.timezone && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Timezone:</span> {channel.timezone}
                            </div>
                          )}
                          
                          {channel.start_time && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Start Time:</span> {channel.start_time}
                            </div>
                          )}
                          
                          {channel.channel_brand_name && (
                            <div className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">Brand:</span> {channel.channel_brand_name}
                            </div>
                          )}
                        </div>
                        
                        {/* Status indicator */}
                        <div className="flex flex-col items-end space-y-1">
                          {channel.distributions_count !== undefined && (
                            <div className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {channel.distributions_count} distributions
                            </div>
                          )}
                          {channel.ssai_count !== undefined && (
                            <div className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">
                              {channel.ssai_count} SSAI
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Tags if available */}
                      {channel.tags && Object.keys(channel.tags).length > 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <div className="text-xs text-gray-500 font-medium mb-1">Tags:</div>
                          <div className="text-xs text-gray-600">
                            {Object.entries(channel.tags).map(([key, value]) => (
                              <div key={key} className="flex justify-between">
                                <span className="font-medium">{key}:</span>
                                <span>{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Metadata if available */}
                      {channel.metadata && Object.keys(channel.metadata).length > 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <div className="text-xs text-gray-500 font-medium mb-1">Metadata:</div>
                          <div className="text-xs text-gray-600">
                            {Object.entries(channel.metadata).map(([key, value]) => (
                              <div key={key} className="flex justify-between">
                                <span className="font-medium">{key}:</span>
                                <span>{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {channels.length === 0 && (
                    <p className="text-gray-500 text-sm">No channels found for this account.</p>
                  )}
                </div>
              </div>
            )}

            {/* Distributions View */}
            {currentView === 'distributions' && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Distributions ({distributions.length})</h3>
                <div className="space-y-3">
                  {distributions.map((distribution) => (
                    <div key={distribution.distribution_id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="font-medium text-sm text-gray-900 mb-2 font-mono">{distribution.distribution_id}</div>
                      <div className="space-y-2">
                        {/* Primary Information */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="text-gray-600">
                            <span className="font-medium">Channel ID:</span> {distribution.channel_id}
                          </div>
                          <div className="text-gray-600">
                            <span className="font-medium">Platform ID:</span> {distribution.platform_id}
                          </div>
                          <div className="text-gray-600">
                            <span className="font-medium">AMG ID:</span> {distribution.amg_id}
                          </div>
                          <div className="text-gray-600">
                            <span className="font-medium">Distribution Type:</span> {distribution.distribution_type || 'N/A'}
                          </div>
                        </div>

                        {/* Configuration */}
                        {distribution.configuration?.channel_brand_name_on_platform && (
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Brand Name on Platform:</span> {distribution.configuration.channel_brand_name_on_platform}
                          </div>
                        )}

                        {/* URLs */}
                        <div className="grid grid-cols-1 gap-1 text-xs">
                          {distribution.monetized_url && (
                            <div className="text-gray-600">
                              <span className="font-medium">Monetized URL:</span> 
                              <a href={distribution.monetized_url} target="_blank" rel="noopener noreferrer" className="ml-1 text-blue-600 hover:underline break-all">
                                {distribution.monetized_url}
                              </a>
                            </div>
                          )}
                          {distribution.non_monetized_url && (
                            <div className="text-gray-600">
                              <span className="font-medium">Non-Monetized URL:</span> 
                              <a href={distribution.non_monetized_url} target="_blank" rel="noopener noreferrer" className="ml-1 text-blue-600 hover:underline break-all">
                                {distribution.non_monetized_url}
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Additional Details */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {distribution.cdn_fee_owner && (
                            <div className="text-gray-600">
                              <span className="font-medium">CDN Fee Owner:</span> {distribution.cdn_fee_owner}
                            </div>
                          )}
                          {distribution.setup_id && (
                            <div className="text-gray-600">
                              <span className="font-medium">Setup ID:</span> {distribution.setup_id}
                            </div>
                          )}
                        </div>

                        {/* Geo Whitelist */}
                        {distribution.geo_whitelist && distribution.geo_whitelist.length > 0 && (
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Geo Whitelist:</span> {distribution.geo_whitelist.join(', ')}
                          </div>
                        )}

                        {/* Status Information */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {distribution.state && (
                            <div className="text-gray-600">
                              <span className="font-medium">State:</span> 
                              <span className={`ml-1 px-2 py-0.5 rounded-full text-xs ${
                                distribution.state === 'active' ? 'bg-green-100 text-green-800' :
                                distribution.state === 'inactive' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {distribution.state}
                              </span>
                            </div>
                          )}
                          {distribution.status && (
                            <div className="text-gray-600">
                              <span className="font-medium">Status:</span> {distribution.status}
                            </div>
                          )}
                        </div>

                        {/* Error Message */}
                        {distribution.error_message && (
                          <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                            <span className="font-medium">Error:</span> {distribution.error_message}
                          </div>
                        )}

                        {/* Timestamps */}
                        <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
                          {distribution.created_at && (
                            <div>
                              <span className="font-medium">Created:</span> {new Date(distribution.created_at).toLocaleDateString()}
                            </div>
                          )}
                          {distribution.updated_at && (
                            <div>
                              <span className="font-medium">Updated:</span> {new Date(distribution.updated_at).toLocaleDateString()}
                            </div>
                          )}
                          {distribution.deleted_at && (
                            <div>
                              <span className="font-medium">Deleted:</span> {new Date(distribution.deleted_at).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {distributions.length === 0 && (
                    <p className="text-gray-500 text-sm">No distributions found for this account.</p>
                  )}
                </div>
              </div>
            )}

            {/* Platforms View */}
            {currentView === 'platforms' && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Platforms ({platforms.length})</h3>
                <div className="space-y-3">
                  {platforms.map((platform) => (
                    <div key={platform.platform_id} className="bg-gray-50 p-3 rounded-lg">
                      <div className="font-medium text-sm text-gray-900">{platform.name}</div>
                      <div className="text-xs text-gray-500 font-mono">{platform.platform_id}</div>
                    </div>
                  ))}
                  {platforms.length === 0 && (
                    <p className="text-gray-500 text-sm">No platforms found for this account.</p>
                  )}
                </div>
              </div>
            )}

            {/* SSAI View */}
            {currentView === 'ssai' && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">SSAI ({ssai.length})</h3>
                <div className="space-y-3">
                  {ssai.map((ssaiItem) => (
                    <div key={ssaiItem.ssai_id} className="bg-gray-50 p-3 rounded-lg">
                      <div className="font-medium text-sm text-gray-900">{ssaiItem.ssai_id}</div>
                      <div className="text-xs text-gray-500">
                        Channel: {ssaiItem.channel_id} | Platform: {ssaiItem.platform_id}
                        {ssaiItem.distribution_id && ` | Distribution: ${ssaiItem.distribution_id}`}
                      </div>
                    </div>
                  ))}
                  {ssai.length === 0 && (
                    <p className="text-gray-500 text-sm">No SSAI found for this account.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
} 