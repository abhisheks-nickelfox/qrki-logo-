import { Link } from 'react-router-dom';
import { ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { SkeletonLoader } from '../Common/SkeletonLoader';
import type { ModelSchema } from '../../types';

interface DataTableProps {
  modelName: string;
  data: any[];
  schema?: ModelSchema;
  isLoading: boolean;
  sort: string;
  onSortChange: (sort: string) => void;
  selectedIds?: Set<number>;
  onSelectAll?: () => void;
  onSelectOne?: (id: number) => void;
  onImageClick?: (url: string, title: string) => void;
}

export function DataTable({ modelName, data, schema, isLoading, sort, onSortChange, selectedIds, onSelectAll, onSelectOne, onImageClick }: DataTableProps) {
  if (isLoading) {
    return (
      <div className="card p-6">
        <SkeletonLoader type="table" rows={8} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No records found</p>
      </div>
    );
  }

  // Use listDisplay from schema config, fallback to all fields if not configured
  const columns = schema?.listDisplay && schema.listDisplay.length > 0 
    ? schema.listDisplay 
    : (schema?.fields ? Object.keys(schema.fields) : Object.keys(data[0] || {}));
  const hasSelection = selectedIds !== undefined && onSelectAll !== undefined && onSelectOne !== undefined;
  const allSelected = hasSelection && selectedIds.size === data.length && data.length > 0;
  
  const handleSort = (field: string) => {
    if (sort === field) {
      onSortChange(`-${field}`);
    } else if (sort === `-${field}`) {
      onSortChange('');
    } else {
      onSortChange(field);
    }
  };

  const getSortIcon = (field: string) => {
    if (sort === field) {
      return <ChevronUpIcon className="h-4 w-4" />;
    }
    if (sort === `-${field}`) {
      return <ChevronDownIcon className="h-4 w-4" />;
    }
    return null;
  };

  const formatValue = (row: any, column: string): React.ReactNode => {
    const value = row[column];
    
    if (value === null || value === undefined) {
      return '-';
    }
    
    // Special handling for logoUrl in College model - make it clickable with preview
    if (modelName === 'College' && column === 'logoUrl' && typeof value === 'string' && value.startsWith('http')) {
      return (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onImageClick) {
              const collegeName = row.name || `College #${row.id}`;
              onImageClick(value, `${collegeName} Logo`);
            }
          }}
          className="inline-flex items-center gap-2 text-pink-600 hover:text-pink-700 hover:underline transition-colors"
        >
          <img 
            src={value} 
            alt="Logo" 
            className="w-8 h-8 object-contain rounded border border-pink-200"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <span className="text-sm font-medium">View Logo</span>
        </button>
      );
    }
    
    // Check if this is a timestamp field
    if (column === 'created_at' || column === 'updated_at' || column === 'deleted_at' ||
        column === 'createdAt' || column === 'updatedAt' || column === 'deletedAt') {
      try {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toLocaleString();
        }
      } catch (error) {
        // If date parsing fails, fall through to default handling
      }
    }
    
    // Check if this is a date string (ISO format)
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      try {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toLocaleString();
        }
      } catch (error) {
        // If date parsing fails, fall through to default handling
      }
    }
    
    // Check if this is a foreign key field
    const fieldSchema = schema?.fields?.[column];
    if (fieldSchema?.isForeignKey && fieldSchema.references) {
      // Try to find the related object in the row data
      const relatedModel = fieldSchema.references.model;
      const relatedData = row[relatedModel];
      
      if (relatedData && typeof relatedData === 'object') {
        // Display the related record's name or title
        const displayValue = relatedData.name || relatedData.title || relatedData.email || `${relatedModel} #${relatedData.id}`;
        return displayValue;
      }
      
      // Fallback to showing the ID
      return `#${value}`;
    }
    
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    if (typeof value === 'string' && value.length > 50) {
      return value.substring(0, 50) + '...';
    }
    return String(value);
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {hasSelection && (
              <th scope="col" className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onSelectAll}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort(column)}
              >
                <div className="flex items-center space-x-1">
                  <span>{schema?.labels?.fields?.[column] || column}</span>
                  {getSortIcon(column)}
                </div>
              </th>
            ))}
            <th scope="col" className="relative px-6 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {data.map((row) => (
            <tr key={row.id} className="hover:bg-gray-50">
              {hasSelection && (
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(row.id)}
                    onChange={() => onSelectOne(row.id)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </td>
              )}
              {columns.map((column) => (
                <td key={column} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {formatValue(row, column)}
                </td>
              ))}
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <Link
                  to={`/models/${modelName}/${row.id}`}
                  className="text-primary-600 hover:text-primary-900"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
