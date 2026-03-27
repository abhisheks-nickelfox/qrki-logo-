import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useModelShow, useModelUpdate } from '../hooks/useModelData';
import { useSchema } from '../hooks/useSchema';
import { useToastContext } from '../contexts/ToastContext';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { FormField } from '../components/Form/FormField';
import { SkeletonLoader } from '../components/Common/SkeletonLoader';
import { validateField, validateForm } from '../utils/validation';

export function ModelEdit() {
  const { modelName, id } = useParams<{ modelName: string; id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();
  const { data: schema } = useSchema();
  const { data, isLoading } = useModelShow(modelName!, id!);
  const updateMutation = useModelUpdate(modelName!, id!);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const modelSchema = schema?.[modelName!];

  useEffect(() => {
    if (data?.data) {
      setFormData(data.data);
    }
  }, [data]);

  if (!modelName || !id) {
    return <div className="p-6">Invalid parameters</div>;
  }

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <SkeletonLoader type="title" />
        </div>
        <div className="card p-6">
          <SkeletonLoader type="form" rows={6} />
        </div>
      </div>
    );
  }

  const fields = modelSchema?.fields ? Object.keys(modelSchema.fields) : Object.keys(formData);
  
  // Get hidden fields from schema configuration
  const hiddenFields = modelSchema?.hiddenFields || [];
  const readonlyFields = modelSchema?.readonlyFields || [];

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleRecordUpdate = (updatedRecord: Record<string, any>) => {
    // Update all fields from the server response
    setFormData((prev) => ({ ...prev, ...updatedRecord }));
    // Clear any errors
    setErrors({});
  };

  const handleBlur = (field: string) => {
    // Validate field on blur
    const fieldSchema = modelSchema?.fields?.[field];
    if (fieldSchema) {
      const error = validateField(formData[field], fieldSchema);
      if (error) {
        setErrors((prev) => ({ ...prev, [field]: error }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields before submit
    if (modelSchema?.fields) {
      const validationErrors = validateForm(formData, modelSchema.fields);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        toast.error('Please fix the validation errors');
        return;
      }
    }

    setErrors({});

    try {
      await updateMutation.mutateAsync(formData);
      toast.success(`${modelName} updated successfully!`);
      navigate(`/models/${modelName}/${id}`);
    } catch (err: any) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
        toast.error('Failed to update record. Please check the form.');
      } else {
        setErrors({ _general: err.message || 'Failed to update record' });
        toast.error(err.message || 'Failed to update record');
      }
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <Link
          to={`/models/${modelName}/${id}`}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          Back to detail
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          Edit {modelName} #{id}
        </h1>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
        <div className="bg-amber-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            Edit {modelName} #{id}
          </h2>
          <p className="text-gray-600 mt-1 text-sm">Update the details below to modify this record</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          {errors._general && (
            <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <p className="text-red-800 font-medium">{errors._general}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fields.map((field) => {
              // Skip hidden fields from configuration
              if (hiddenFields.includes(field)) {
                return null;
              }
              
              // Skip system fields that should be auto-managed
              if (field === 'id' || 
                  field === 'createdAt' || field === 'updatedAt' || 
                  field === 'created_at' || field === 'updated_at' ||
                  field === 'deletedAt' || field === 'deleted_at' ||
                  field.toLowerCase().endsWith('_at') ||
                  field.toLowerCase().includes('timestamp')) {
                return null;
              }

              const fieldSchema = modelSchema?.fields?.[field];
              if (!fieldSchema) return null;

              // Skip fields that are clearly system/session fields without proper configuration
              if (field.toLowerCase().includes('session') && !fieldSchema.references) {
                return null;
              }

              // Skip auto-increment and auto-generated fields
              if (fieldSchema.autoIncrement || fieldSchema.primaryKey) {
                return null;
              }
              
              // Check if field is readonly
              const isReadonly = readonlyFields.includes(field);

              // Determine if this should span full width (textareas, long text fields)
              const isFullWidth = fieldSchema.widget === 'file' ||
                                 fieldSchema.widget === 'textarea' || 
                                 fieldSchema.type === 'TEXT' || 
                                 field.toLowerCase().includes('description') ||
                                 field.toLowerCase().includes('notes') ||
                                 field.toLowerCase().includes('comment');

              const fieldLabel = schema?.labels?.fields?.[field];
              return (
                <div key={field} className={`${isFullWidth ? 'md:col-span-2' : ''}`}>
                  <FormField
                    name={field}
                    label={typeof fieldLabel === 'string' ? fieldLabel : field}
                    value={formData[field]}
                    onChange={(value) => handleChange(field, value)}
                    onBlur={() => handleBlur(field)}
                    onRecordUpdate={handleRecordUpdate}
                    fieldSchema={{
                      ...fieldSchema,
                      modelName: modelName,
                      recordId: id
                    }}
                    error={errors[field]}
                    disabled={isReadonly}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200 mt-6">
            <Link 
              to={`/models/${modelName}/${id}`} 
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 transition-colors"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Cancel
            </Link>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex items-center justify-center px-6 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {updateMutation.isPending ? (
                <>
                  <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
