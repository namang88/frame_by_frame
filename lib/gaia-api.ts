export interface GaiaAccount {
  amg_id: string;
  name: string;
  deployments?: Array<{
    domain: string;
    name: string;
  }>;
  metadata?: {
    created_at: string;
    updated_at: string;
  };
}

export interface GaiaChannel {
  channel_id: string;
  name: string;
  amg_id: string; // Account reference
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

  async getAllChannels(): Promise<GaiaChannel[]> {
    const allChannels: GaiaChannel[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const response = await this.makeRequest<PaginatedResponse<GaiaChannel>>('/channels', {
        page,
        limit,
      });

      allChannels.push(...response.result);

      // Calculate total pages based on total and per_page
      const totalPages = Math.ceil(response.total / response.per_page);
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

export const gaiaAPI = new GaiaAPI(); 