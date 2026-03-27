import { useEffect, useState } from 'react';
import { useAdmin } from '../../contexts/AdminContext';

interface RelationWidgetProps {
  value: any;
  onChange: (value: any) => void;
  onBlur?: () => void;
  relatedModel: string;
  required?: boolean;
  disabled?: boolean;
}

export function RelationWidget({
  value,
  onChange,
  onBlur,
  relatedModel,
  required = false,
  disabled = false
}: RelationWidgetProps) {
  const { apiClient } = useAdmin();
  const [options, setOptions] = useState<Array<{ value: number; label: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modelName, setModelName] = useState<string>('');

  useEffect(() => {
    const findModelName = async () => {
      try {
        // Get schema to find the model name from reference
        const schema = await apiClient.getSchema();
        
        // First, try to find model by exact name match (for cases like "Province")
        if (schema[relatedModel]) {
          setModelName(relatedModel);
          return relatedModel;
        }
        
        // Then try to find model by resource path match (for cases like "provinces" -> "Province")
        for (const [name, modelSchema] of Object.entries(schema)) {
          if (modelSchema.resource === relatedModel) {
            setModelName(name);
            return name;
          }
        }
        
        // Finally, try to find model by table name match (for cases like "property_use_types" -> "PropertyUseType")
        // This handles Sequelize references that use table names
        for (const [name] of Object.entries(schema)) {
          // Convert table name to expected model name format (handle pluralization)
          let tableName = relatedModel;
          
          // Remove common plural endings to get singular form
          if (tableName.endsWith('_types')) {
            tableName = tableName.replace('_types', '_type');
          } else if (tableName.endsWith('_ratings')) {
            tableName = tableName.replace('_ratings', '_rating');
          } else if (tableName.endsWith('_periods')) {
            tableName = tableName.replace('_periods', '_period');
          } else if (tableName.endsWith('_inquiries')) {
            tableName = tableName.replace('_inquiries', '_inquiry');
          } else if (tableName.endsWith('s') && !tableName.endsWith('ss')) {
            tableName = tableName.slice(0, -1); // Remove trailing 's'
          }
          
          const expectedModelName = tableName
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join('');
          
          if (name === expectedModelName) {
            setModelName(name);
            return name;
          }
        }
        
        console.warn(`Could not find model for reference: ${relatedModel}`);
        // Fallback: try to convert reference to model name
        const fallbackName = relatedModel
          .split('_')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join('');
        setModelName(fallbackName);
        return fallbackName;
      } catch (err) {
        console.error('Failed to load schema:', err);
        // Fallback: try to convert reference to model name
        const fallbackName = relatedModel
          .split('_')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join('');
        setModelName(fallbackName);
        return fallbackName;
      }
    };

    const fetchOptions = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Find the correct model name
        const actualModelName = await findModelName();
        
        // Fetch all records from the related model
        const response = await apiClient.list(actualModelName, { limit: 100 });
        
        // Convert records to options
        const opts = response.data.map((record: any) => ({
          value: record.id,
          // Try to find a display field (name, title, label, email, code, etc.)
          label: record.name || record.title || record.label || record.email || record.code || `${actualModelName} #${record.id}`
        }));
        
        setOptions(opts);
      } catch (err: any) {
        console.error(`Failed to fetch ${relatedModel} options:`, err);
        setError(`Failed to load ${relatedModel} options`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOptions();
  }, [relatedModel, apiClient]);

  if (isLoading) {
    return (
      <div className="relative">
        <select
          disabled
          className="block w-full rounded-xl border-gray-300 shadow-sm bg-gray-50 px-4 py-3 pr-10 text-gray-500 cursor-not-allowed"
        >
          <option>Loading options...</option>
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="animate-spin w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative">
        <select
          disabled
          className="block w-full rounded-xl border-red-300 shadow-sm bg-red-50 px-4 py-3 pr-10 text-red-700 cursor-not-allowed"
        >
          <option>{error}</option>
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <select
        value={value ? String(value) : ''}
        onChange={(e) => {
          const selectedValue = e.target.value;
          if (!selectedValue) {
            onChange(null);
            return;
          }
          
          // Check if the value is a UUID (contains hyphens) or an integer
          const isUUID = selectedValue.includes('-');
          const parsedValue = isUUID ? selectedValue : parseInt(selectedValue, 10);
          
          console.log('RelationWidget onChange:', { 
            field: relatedModel, 
            selectedValue, 
            isUUID, 
            parsedValue 
          });
          
          onChange(parsedValue);
        }}
        onBlur={onBlur}
        disabled={disabled}
        required={required}
        className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 pr-10 appearance-none cursor-pointer"
      >
        <option value="" className="text-gray-500">
          🔽 Select {modelName || relatedModel}
        </option>
        {options.map((option) => (
          <option key={option.value} value={String(option.value)} className="text-gray-900">
            {option.label}
          </option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
        </svg>
      </div>
    </div>
  );
}
