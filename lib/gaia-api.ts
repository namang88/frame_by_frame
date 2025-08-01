export interface GaiaAccount {
  amg_id: string;
  name: string;
  domain_name?: string;
  order_id?: string;
  tags?: string[];
  description_short?: string;
  description_long?: string;
  state?: string;
  deployments?: Array<{
    domain: string;
    name: string;
  }>;
  metadata?: {
    created_at: string;
    updated_at: string;
    order_id?: string;
    tags?: string[];
    description_short?: string;
    description_long?: string;
    state?: string;
  };
}

export interface GaiaChannel {
  channel_id: string;
  name: string;
  amg_id: string; // Account reference
  channel_type?: string;
  genre?: string;
  timezone?: string;
  start_time?: string;
  channel_brand_name?: string;
  tags?: string[];
  state?: string;
  created_at?: string;
  updated_at?: string;
  metadata?: any;
}

export interface GaiaPlatform {
  platform_id: string;
  name: string;
  amg_id: string; // Account reference
}

export interface GaiaDistribution {
  distribution_id: string;
  channel_id: string;
  platform_id: string;
  amg_id: string;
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

export interface GaiaSSAI {
  ssai_id: string;
  channel_id: string;
  platform_id: string;
  distribution_id?: string;
}

export interface PaginatedResponse<T> {
  page: number;
  per_page: number;
  result: T[];
  total: number;
}

class GaiaAPI {
  private baseUrl: string;
  private apiToken: string;
  private teamHeader: string;

  constructor() {
    this.baseUrl = process.env.GAIA_API_BASE_URL!;
    this.apiToken = process.env.GAIA_API_TOKEN!;
    this.teamHeader = process.env.GAIA_TEAM_HEADER!;
  }

  private async makeRequest<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, value.toString());
        }
      });
    }

    const response = await fetch(url.toString(), {
      headers: {
        'apikey': this.apiToken,
        'x-team-id': this.teamHeader,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getAllAccounts(): Promise<GaiaAccount[]> {
    const allAccounts: GaiaAccount[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const response = await this.makeRequest<PaginatedResponse<GaiaAccount>>('/accounts', {
        page,
        limit,
      });

      allAccounts.push(...response.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(response.total / response.per_page);
      if (page >= totalPages) {
        break;
      }

      page++;
    }

    return allAccounts;
  }

  async getAllChannels(accountId?: string): Promise<GaiaChannel[]> {
    const allChannels: GaiaChannel[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const headers: Record<string, string> = {
        'apikey': this.apiToken,
        'x-team-id': this.teamHeader,
        'Content-Type': 'application/json',
      };

      // Add account-specific header if provided
      if (accountId) {
        headers['x-account-id'] = accountId;
      }

      const url = new URL(`${this.baseUrl}/channels`);
      url.searchParams.append('page', page.toString());
      url.searchParams.append('limit', limit.toString());

      const response = await fetch(url.toString(), { headers });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json() as PaginatedResponse<GaiaChannel>;
      allChannels.push(...data.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(data.total / data.per_page);
      if (page >= totalPages) {
        break;
      }

      page++;
    }

    return allChannels;
  }

  async getAllPlatforms(): Promise<GaiaPlatform[]> {
    const allPlatforms: GaiaPlatform[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const response = await this.makeRequest<PaginatedResponse<GaiaPlatform>>('/platforms', {
        page,
        limit,
      });

      allPlatforms.push(...response.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(response.total / response.per_page);
      if (page >= totalPages) {
        break;
      }

      page++;
    }

    return allPlatforms;
  }

  async getAllDistributions(): Promise<GaiaDistribution[]> {
    const allDistributions: GaiaDistribution[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const response = await this.makeRequest<PaginatedResponse<GaiaDistribution>>('/distributions', {
        page,
        limit,
      });

      allDistributions.push(...response.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(response.total / response.per_page);
      if (page >= totalPages) {
        break;
      }

      page++;
    }

    return allDistributions;
  }

  async getAllSSAI(): Promise<GaiaSSAI[]> {
    const allSSAI: GaiaSSAI[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const response = await this.makeRequest<PaginatedResponse<GaiaSSAI>>('/ssai', {
        page,
        limit,
      });

      allSSAI.push(...response.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(response.total / response.per_page);
      if (page >= totalPages) {
        break;
      }

      page++;
    }

    return allSSAI;
  }
}

export { GaiaAPI };
export const gaiaAPI = new GaiaAPI(); 