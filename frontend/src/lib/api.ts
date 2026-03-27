import axios, { AxiosInstance } from 'axios';
import type {
  Schema,
  ListResponse,
  ShowResponse,
  CreateResponse,
  UpdateResponse,
  DeleteResponse,
  BulkDeleteResponse,
  BulkUpdateResponse,
  QueryParams,
} from '../types';

export class ApiClient {
  private client: AxiosInstance;
  private schema: Schema | null = null;
  private schemaPromise: Promise<Schema> | null = null;

  constructor(baseURL: string) {
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('admin_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor to handle auth errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid - clear auth and redirect to login
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Ensure schema is loaded before making API calls
  private async ensureSchema(): Promise<void> {
    if (this.schema) {
      return; // Schema already loaded
    }
    
    if (!this.schemaPromise) {
      // Start loading schema if not already loading
      this.schemaPromise = this.getSchema();
    }
    
    await this.schemaPromise;
  }

  // Get resource path for a model (uses pluralized lowercase version)
  private getResourcePath(modelName: string): string {
    // If schema is loaded, use the resource field
    if (this.schema && this.schema[modelName]) {
      return this.schema[modelName].resource || modelName.toLowerCase();
    }
    // Fallback: just lowercase the model name (should not happen after ensureSchema)
    return modelName.toLowerCase();
  }

  // Get schema for all models
  async getSchema(): Promise<Schema> {
    if (this.schema) {
      return this.schema; // Return cached schema
    }
    
    const response = await this.client.get<{ success: boolean; data: Schema }>('/schema');
    this.schema = response.data.data; // Cache the schema
    return response.data.data;
  }

  // List records
  async list<T = any>(model: string, params?: QueryParams): Promise<ListResponse<T>> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.get<{ success: boolean; data: T[]; meta: any }>(`/${resourcePath}`, { params });
    
    // Transform response to match ListResponse interface
    return {
      success: response.data.success,
      data: response.data.data,
      meta: {
        total: response.data.meta.total,
        limit: response.data.meta.limit,
        offset: response.data.meta.page ? (response.data.meta.page - 1) * response.data.meta.limit : 0
      }
    };
  }

  // Get single record
  async show<T = any>(model: string, id: string | number, params?: QueryParams): Promise<ShowResponse<T>> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.get<{ success: boolean; data: T }>(`/${resourcePath}/${id}`, { params });
    return {
      success: response.data.success,
      data: response.data.data
    };
  }

  // Create record
  async create<T = any>(model: string, data: any): Promise<CreateResponse<T>> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.post<{ success: boolean; data: T }>(`/${resourcePath}`, data);
    return {
      success: response.data.success,
      data: response.data.data
    };
  }

  // Update record
  async update<T = any>(model: string, id: string | number, data: any): Promise<UpdateResponse<T>> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.put<{ success: boolean; data: T }>(`/${resourcePath}/${id}`, data);
    return {
      success: response.data.success,
      data: response.data.data
    };
  }

  // Delete record
  async delete(model: string, id: string | number): Promise<DeleteResponse> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.delete<{ success: boolean; message: string }>(`/${resourcePath}/${id}`);
    return {
      success: response.data.success,
      message: response.data.message
    };
  }

  // Bulk delete
  async bulkDelete(model: string, ids: (string | number)[]): Promise<BulkDeleteResponse> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.post<{ success: boolean; deleted: number }>(`/${resourcePath}/bulk-delete`, { ids });
    return {
      success: response.data.success,
      deleted: response.data.deleted || 0
    };
  }

  // Bulk update
  async bulkUpdate(model: string, ids: (string | number)[], data: any): Promise<BulkUpdateResponse> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.post<{ success: boolean; updated: number }>(`/${resourcePath}/bulk-update`, { ids, data });
    return {
      success: response.data.success,
      updated: response.data.updated || 0
    };
  }

  // Count records
  async count(model: string, params?: QueryParams): Promise<number> {
    await this.ensureSchema();
    const resourcePath = this.getResourcePath(model);
    const response = await this.client.get<{ success: boolean; data: { count: number } }>(`/${resourcePath}/count`, { params });
    return response.data.data.count;
  }

  // Auth endpoints
  async login(username: string, password: string): Promise<{ token: string; user: any }> {
    const response = await this.client.post<{ success: boolean; token: string; user: any }>('/auth/login', {
      username,
      password,
    });
    return { token: response.data.token, user: response.data.user };
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout');
  }

  async me(): Promise<any> {
    const response = await this.client.get<{ success: boolean; data: any }>('/auth/me');
    return response.data.data;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.client.post('/auth/change-password', { currentPassword, newPassword });
  }

  // Get UI configuration
  async getConfig(): Promise<{ ui: { showDashboard: boolean; defaultRoute: string } }> {
    const response = await this.client.get<{ ui: { showDashboard: boolean; defaultRoute: string } }>('/config');
    return response.data;
  }
}

// Create API client instance
export function createApiClient(baseURL: string): ApiClient {
  return new ApiClient(baseURL);
}
