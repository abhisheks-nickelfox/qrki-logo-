import { useState } from 'react';
import { FunnelIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { ModelSchema } from '../../types';

interface FilterBarProps {
  schema?: ModelSchema;
  filters: Record<string, any>;
  onFiltersChange: (filters: Record<string, any>) => void;
}

export function FilterBar({ schema, filters, onFiltersChange }: FilterBarProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!schema || !schema.filterFields || schema.filterFields.length === 0) {
    return null;
  }

  const filterFields = schema.filterFields;
  const activeFilterCount = Object.keys(filters).length;

  const handleFilterChange = (field: string, value: any) => {
    if (value === '' || value === null || value === undefined) {
      // Remove filter
      const newFilters = { ...filters };
      delete newFilters[field];
      onFiltersChange(newFilters);
    } else {
      // Add/update filter
      onFiltersChange({ ...filters, [field]: value });
    }
  };

  const handleClearFilters = () => {
    onFiltersChange({});
  };

  const renderFilterInput = (field: string) => {
    const fieldSchema = schema.fields[field];
    if (!fieldSchema) return null;

    const currentValue = filters[field] || '';

    // Handle ENUM fields
    if (fieldSchema.type === 'ENUM' && fieldSchema.options) {
      return (
        <select
          value={currentValue}
          onChange={(e) => handleFilterChange(field, e.target.value)}
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
        >
          <option value="">All</option>
          {fieldSchema.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    // Handle boolean fields
    if (fieldSchema.type === 'BOOLEAN') {
      return (
        <select
          value={currentValue}
          onChange={(e) => handleFilterChange(field, e.target.value)}
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
        >
          <option value="">All</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      );
    }

    // Handle foreign key fields
    if (fieldSchema.isForeignKey && fieldSchema.references) {
      // For now, use text input - could be enhanced with relation dropdown
      return (
        <input
          type="text"
          value={currentValue}
          onChange={(e) => handleFilterChange(field, e.target.value)}
          placeholder={`Filter by ${field}...`}
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
        />
      );
    }

    // Handle number fields
    if (fieldSchema.type === 'INTEGER' || fieldSchema.type === 'FLOAT' || fieldSchema.type === 'DECIMAL') {
      return (
        <input
          type="number"
          value={currentValue}
          onChange={(e) => handleFilterChange(field, e.target.value)}
          placeholder={`Filter by ${field}...`}
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
        />
      );
    }

    // Default: text input
    return (
      <input
        type="text"
        value={currentValue}
        onChange={(e) => handleFilterChange(field, e.target.value)}
        placeholder={`Filter by ${field}...`}
        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
      />
    );
  };

  return (
    <div className="mb-4">
      {/* Filter Toggle Button */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
        >
          <FunnelIcon className="h-4 w-4 mr-2" />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              {activeFilterCount}
            </span>
          )}
        </button>

        {activeFilterCount > 0 && (
          <button
            onClick={handleClearFilters}
            className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            <XMarkIcon className="h-4 w-4 mr-1" />
            Clear all
          </button>
        )}
      </div>

      {/* Filter Panel */}
      {isOpen && (
        <div className="card p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filterFields.map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field}
                </label>
                {renderFilterInput(field)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
