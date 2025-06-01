import axiosService, { getBaseURL } from '../../helpers/axios';

// Types for API responses and requests
export interface OS {
  id: string;
  name: string;
}

export interface PackageVersion {
  id: string;
  display_name: string;
  description: string;
  version_options: string[];
  default_version: string;
  filename: string;
}

export interface PackageListResponse {
  os_id: string;
  packages: PackageVersion[];
  total_count: number;
}

export interface SelectedPackage {
  id: string;
  version?: string;
}

export interface ScriptGeneratorRequest {
  os: string;
  packages: SelectedPackage[];
}

// API client for Linux Script Generator
export const linuxScriptGeneratorApi = {
  /**
   * Get list of supported operating systems
   */
  getOSList: async (): Promise<OS[]> => {
    const response = await axiosService.get<OS[]>(`${getBaseURL()}/ai/linux-script-generator/os/`);
    return response.data;
  },

  /**
   * Get list of available packages for an OS
   * @param osId - The OS identifier
   */
  getPackages: async (osId: string): Promise<PackageVersion[]> => {
    const response = await axiosService.get<PackageListResponse>(`${getBaseURL()}/ai/linux-script-generator/linux/packages/`, {
      params: { os: osId }
    });
    return response.data.packages;
  },

  /**
   * Generate script using the stable engine
   * @param request - The script generation request
   */
  generateStableScript: async (request: ScriptGeneratorRequest): Promise<string> => {
    const response = await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/linux/generate/stable/`, request, {
      responseType: 'text'
    });
    return response.data;
  },

  /**
   * Generate script using the beta AI engine
   * @param request - The script generation request
   */
  generateBetaScript: async (request: ScriptGeneratorRequest): Promise<string> => {
    const response = await axiosService.post(`${getBaseURL()}/ai/linux-script-generator/linux/generate/beta/`, request, {
      responseType: 'text'
    });
    return response.data;
  }
};

export default linuxScriptGeneratorApi;