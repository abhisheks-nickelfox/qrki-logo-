import { FieldSchema } from '../../types';
import { SelectWidget } from './SelectWidget';
import { RelationWidget } from './RelationWidget';
import { FileUploadWidget } from './FileUploadWidget';

interface FormFieldProps {
  name: string;
  label: string;
  value: any;
  onChange: (value: any) => void;
  onBlur?: () => void;
  onRecordUpdate?: (record: Record<string, any>) => void;
  fieldSchema: FieldSchema;
  error?: string;
  disabled?: boolean;
}

export function FormField({
  name,
  label,
  value,
  onChange,
  onBlur,
  onRecordUpdate,
  fieldSchema,
  error,
  disabled = false
}: FormFieldProps) {
  const renderWidget = () => {
    const { widget, type, options, isForeignKey, references } = fieldSchema;
    
    // Handle file upload fields
    if (widget === 'file' || type === 'FILE') {
      return (
        <FileUploadWidget
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          onRecordUpdate={onRecordUpdate}
          fieldName={name}
          modelName={fieldSchema.modelName || ''}
          recordId={fieldSchema.recordId}
          accept={fieldSchema.accept}
          maxSize={fieldSchema.maxSize}
          disabled={disabled}
          required={!fieldSchema.allowNull}
        />
      );
    }
    
    // Handle foreign key fields (relations)
    if ((isForeignKey && references) || widget === 'relation') {
      const relatedModel = references?.model || fieldSchema.relatedModel;
      if (!relatedModel) {
        console.warn(`Foreign key field ${name} missing references.model`);
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            className="mt-1 block w-full rounded-md border-red-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
            placeholder="Missing relation configuration"
          />
        );
      }
      
      console.log('FormField rendering RelationWidget for:', name, 'with value:', value, 'relatedModel:', relatedModel);
      return (
        <RelationWidget
          value={value}
          onChange={(newValue) => {
            console.log('FormField RelationWidget onChange:', name, newValue);
            onChange(newValue);
          }}
          onBlur={onBlur}
          relatedModel={relatedModel}
          required={!fieldSchema.allowNull}
          disabled={disabled}
        />
      );
    }
    
    // Handle select widget (ENUM fields or configured select)
    if (widget === 'select' || (type === 'ENUM' && options)) {
      return (
        <SelectWidget
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          options={options || []}
          required={!fieldSchema.allowNull}
          disabled={disabled}
        />
      );
    }
    
    // Handle checkbox (boolean)
    if (type === 'BOOLEAN' || widget === 'checkbox') {
      return (
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors">
          <input
            type="checkbox"
            checked={value || false}
            onChange={(e) => onChange(e.target.checked)}
            onBlur={onBlur}
            disabled={disabled}
            className="h-5 w-5 text-primary-600 focus:ring-primary-500 border-gray-300 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <span className="text-sm text-gray-700">Enable this option</span>
        </div>
      );
    }
    
    // Handle textarea
    if (widget === 'textarea') {
      return (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          rows={4}
          className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 resize-none disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
          placeholder="Enter your text here..."
        />
      );
    }
    
    // Handle number
    if (type === 'INTEGER' || type === 'FLOAT' || type === 'DECIMAL') {
      return (
        <div className="relative">
          <input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(parseFloat(e.target.value) || '')}
            onBlur={onBlur}
            disabled={disabled}
            className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 pr-10 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
            placeholder="0"
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
            </svg>
          </div>
        </div>
      );
    }
    
    // Handle date with better UX
    if (type === 'DATE' || type === 'DATEONLY') {
      return (
        <div className="relative">
          <input
            type="date"
            value={value ? (typeof value === 'string' ? value.split('T')[0] : new Date(value).toISOString().split('T')[0]) : ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled}
            className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 pr-10 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
      );
    }
    
    // Handle datetime with better UX
    if (type === 'DATE' && !type.includes('ONLY')) {
      return (
        <div className="relative">
          <input
            type="datetime-local"
            value={value ? new Date(value).toISOString().slice(0, 16) : ''}
            onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
            onBlur={onBlur}
            disabled={disabled}
            className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 pr-10 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      );
    }
    
    // Default: text input
    return (
      <div className="relative">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white px-4 py-3 pr-10 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
          placeholder="Enter value..."
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </div>
      </div>
    );
  };
  
  return (
    <div className="form-field group">
      <label htmlFor={name} className="block text-sm font-semibold text-gray-800 mb-2 transition-colors group-focus-within:text-primary-600">
        <span className="flex items-center gap-2">
          {label.charAt(0).toUpperCase() + label.slice(1).replace(/([A-Z])/g, ' $1')}
          {!fieldSchema.allowNull && (
            <span className="text-red-500 text-xs">*</span>
          )}
        </span>
      </label>
      <div className="relative">
        {renderWidget()}
        {error && (
          <div className="absolute -bottom-6 left-0 flex items-center gap-1 text-red-600">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-xs font-medium">{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
