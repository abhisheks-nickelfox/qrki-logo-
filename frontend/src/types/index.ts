// Core types for NodeForge Admin UI

export interface AdminConfig {
  apiUrl: string;
  title?: string;
  theme?: ThemeConfig;
  models?: Record<string, ModelConfig>;
}

export interface ThemeConfig {
  primaryColor?: string;
  darkMode?: boolean;
}

export interface ModelConfig {
  icon?: string;
  listDisplay?: string[];
  searchFields?: string[];
  sortableFields?: string[];
  filterFields?: string[];
}

export interface Schema {
  [modelName: string]: ModelSchema;
}

export interface ModelSchema {
  name: string;
  resource: string; // API resource path (pluralized lowercase)
  fields: Record<string, FieldSchema>;
  relations: Record<string, RelationSchema>;
  listDisplay: string[];
  searchFields: string[];
  sortableFields: string[];
  filterFields: string[];
  hiddenFields?: string[];
  readonlyFields?: string[];
  labels?: {
    singular?: string;
    plural?: string;
    fields?: Record<string, string>;
  };
}

export interface FieldSchema {
  type: string;
  primaryKey?: boolean;
  autoIncrement?: boolean;
  allowNull?: boolean;
  defaultValue?: any;
  widget: string;
  validation: Record<string, any>;
  // ENUM support
  enumValues?: string[];
  options?: Array<{ value: string; label: string }>;
  // Foreign key support
  isForeignKey?: boolean;
  references?: {
    model: string;
    key: string;
  };
  relatedModel?: string; // Alternative way to specify related model
  // File upload support
  modelName?: string;
  recordId?: string | number;
  accept?: string[];
  maxSize?: number;
}

export interface RelationSchema {
  type: string; // 'BelongsTo', 'HasMany', 'HasOne', 'BelongsToMany'
  model: string;
  foreignKey: string;
  as: string;
}

export interface ListResponse<T = any> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface ShowResponse<T = any> {
  success: boolean;
  data: T;
}

export interface CreateResponse<T = any> {
  success: boolean;
  data: T;
}

export interface UpdateResponse<T = any> {
  success: boolean;
  data: T;
}

export interface DeleteResponse {
  success: boolean;
  message: string;
}

export interface BulkDeleteResponse {
  success: boolean;
  deleted: number;
}

export interface BulkUpdateResponse {
  success: boolean;
  updated: number;
}

export interface QueryParams {
  limit?: number;
  offset?: number;
  search?: string;
  sort?: string;
  filter?: Record<string, any>;
  include?: string;
}
