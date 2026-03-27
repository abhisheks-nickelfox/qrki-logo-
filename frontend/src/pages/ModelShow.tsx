import { useParams, Link, useNavigate } from 'react-router-dom';
import { useModelShow, useModelDelete } from '../hooks/useModelData';
import { useSchema } from '../hooks/useSchema';
import { useToastContext } from '../contexts/ToastContext';
import { PencilIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { SkeletonLoader } from '../components/Common/SkeletonLoader';
import { ImageViewerModal } from '../components/Common/ImageViewerModal';
import { useState } from 'react';
import type React from 'react';

export function ModelShow() {
  const { modelName, id } = useParams<{ modelName: string; id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();
  const { data: schema } = useSchema();
  const [imageViewer, setImageViewer] = useState({ isOpen: false, url: '', title: '' });
  
  const modelSchema = schema?.[modelName!];
  
  // Build include parameter for relations
  const includeRelations = modelSchema?.relations 
    ? Object.values(modelSchema.relations)
        .filter(rel => rel.type === 'BelongsTo')
        .map(rel => rel.model)
        .join(',')
    : undefined;
  
  const { data, isLoading, error } = useModelShow(modelName!, id!, {
    include: includeRelations
  });
  const deleteMutation = useModelDelete(modelName!);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(id!);
      toast.success(`${modelName} deleted successfully!`);
      navigate(`/models/${modelName}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete record');
      console.error('Delete failed:', err);
    }
  };

  if (!modelName || !id) {
    return <div className="p-6">Invalid parameters</div>;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-red-800">Error loading data: {(error as Error).message}</p>
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <SkeletonLoader type="title" />
        </div>
        <div className="card p-6">
          <SkeletonLoader type="card" rows={8} />
        </div>
      </div>
    );
  }

  const record = data.data;
  const fields = modelSchema?.fields ? Object.keys(modelSchema.fields) : Object.keys(record);

  const formatValue = (field: string, value: any): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400 italic">-</span>;
    }
    
    // Handle image URLs (logoUrl, imageUrl, etc.)
    if ((field.toLowerCase().includes('logo') || field.toLowerCase().includes('image')) && 
        typeof value === 'string' && 
        (value.startsWith('http://') || value.startsWith('https://'))) {
      return (
        <div className="flex items-center gap-3">
          <img 
            src={value} 
            alt={field}
            className="w-16 h-16 object-contain rounded-lg border-2 border-pink-200 bg-white p-1"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64"%3E%3Crect fill="%23fce7f3" width="64" height="64"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23ec4899" font-size="10"%3ENo Image%3C/text%3E%3C/svg%3E';
            }}
          />
          <div className="flex flex-col gap-2">
            <button
              onClick={() => setImageViewer({ isOpen: true, url: value, title: `${modelName} ${field}` })}
              className="text-sm font-medium text-pink-600 hover:text-pink-700 hover:underline"
            >
              View Full Size
            </button>
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-gray-700 hover:underline"
            >
              Open in new tab →
            </a>
          </div>
        </div>
      );
    }
    
    // Check if this is a foreign key field
    const fieldSchema = modelSchema?.fields?.[field];
    if (fieldSchema?.isForeignKey && fieldSchema.references) {
      const relatedModel = fieldSchema.references.model;
      const relatedData = record[relatedModel];
      
      if (relatedData && typeof relatedData === 'object') {
        const displayValue = relatedData.name || relatedData.title || relatedData.email || `${relatedModel} #${relatedData.id}`;
        return (
          <Link
            to={`/models/${relatedModel}/${relatedData.id}`}
            className="text-pink-600 hover:text-pink-700 font-medium hover:underline"
          >
            {displayValue}
          </Link>
        );
      }
      
      // Fallback to showing the ID with link
      return (
        <Link
          to={`/models/${relatedModel}/${value}`}
          className="text-pink-600 hover:text-pink-700 font-medium hover:underline"
        >
          {relatedModel} #{value}
        </Link>
      );
    }
    
    if (typeof value === 'boolean') {
      return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {value ? 'Yes' : 'No'}
        </span>
      );
    }
    if (typeof value === 'object') {
      return <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto">{JSON.stringify(value, null, 2)}</pre>;
    }
    return <span className="text-gray-900">{String(value)}</span>;
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <Link
          to={`/models/${modelName}`}
          className="inline-flex items-center text-sm text-gray-500 hover:text-pink-600 mb-4 transition-colors"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          Back to {modelName}
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {modelName} #{id}
            </h1>
            <p className="mt-1 text-sm text-gray-500">View record details</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/models/${modelName}/${id}/edit`}
              className="inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-lg text-sm font-medium hover:from-pink-600 hover:to-rose-600 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 transition-all shadow-sm"
            >
              <PencilIcon className="h-5 w-5 mr-2" />
              Edit
            </Link>
            <button
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="inline-flex items-center justify-center px-4 py-2 border border-red-300 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
            >
              <TrashIcon className="h-5 w-5 mr-2" />
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border-2 border-pink-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-pink-50 to-rose-50 px-6 py-3 border-b border-pink-100">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Record Details</h2>
        </div>
        <dl className="divide-y divide-pink-50">
          {fields.map((field) => (
            <div key={field} className="px-6 py-4 sm:grid sm:grid-cols-3 sm:gap-4 hover:bg-pink-50/50 transition-colors">
              <dt className="text-sm font-semibold text-gray-700">
                {modelSchema?.labels?.fields?.[field] || field}
              </dt>
              <dd className="mt-1 text-sm sm:col-span-2 sm:mt-0">
                {formatValue(field, record[field])}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Image Viewer Modal */}
      <ImageViewerModal
        isOpen={imageViewer.isOpen}
        onClose={() => setImageViewer({ ...imageViewer, isOpen: false })}
        imageUrl={imageViewer.url}
        title={imageViewer.title}
      />
    </div>
  );
}
