import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useModelList, useModelBulkDelete, useModelBulkUpdate } from '../hooks/useModelData';
import { useSchema } from '../hooks/useSchema';
import { PlusIcon, TrashIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { DataTable } from '../components/Table/DataTable';
import { Pagination } from '../components/Common/Pagination';
import { SearchBar } from '../components/Common/SearchBar';
import { FilterBar } from '../components/Common/FilterBar';
import { BulkUpdateModal } from '../components/Common/BulkUpdateModal';
import { ImageViewerModal } from '../components/Common/ImageViewerModal';
import { useToastContext } from '../contexts/ToastContext';

export function ModelList() {
  const { modelName } = useParams<{ modelName: string }>();
  const { data: schema } = useSchema();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<string>('');
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isBulkUpdateModalOpen, setIsBulkUpdateModalOpen] = useState(false);
  const [imageViewer, setImageViewer] = useState({ isOpen: false, url: '', title: '' });
  
  // Reset filters, search, sort, and selection when model changes
  useEffect(() => {
    setFilters({});
    setSearch('');
    setSort('');
    setSelectedIds(new Set());
    setPage(1);
  }, [modelName]);
  
  const limit = 20;
  const offset = (page - 1) * limit;

  const modelSchema = schema?.[modelName!];
  
  // Build include parameter for relations
  const includeRelations = modelSchema?.relations 
    ? Object.values(modelSchema.relations)
        .filter(rel => rel.type === 'BelongsTo')
        .map(rel => rel.model)
        .join(',')
    : undefined;

  // Memoize params to ensure stable reference and proper React Query cache invalidation
  const queryParams = useMemo(() => ({
    limit,
    offset,
    search: search || undefined,
    sort: sort || undefined,
    include: includeRelations,
    filter: Object.keys(filters).length > 0 ? filters : undefined,
  }), [limit, offset, search, sort, includeRelations, filters]);

  const { data, isLoading, error } = useModelList(modelName!, queryParams);

  const bulkDeleteMutation = useModelBulkDelete(modelName!);
  const bulkUpdateMutation = useModelBulkUpdate(modelName!);
  const toast = useToastContext();

  const handleSelectAll = () => {
    if (selectedIds.size === data?.data.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data?.data.map((item: any) => item.id) || []));
    }
  };

  const handleSelectOne = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select at least one record');
      return;
    }

    if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} record(s)?`)) {
      return;
    }

    try {
      await bulkDeleteMutation.mutateAsync(Array.from(selectedIds));
      toast.success(`Successfully deleted ${selectedIds.size} record(s)`);
      setSelectedIds(new Set());
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete records');
    }
  };

  const handleBulkUpdate = async (data: Record<string, any>) => {
    if (selectedIds.size === 0) {
      toast.error('Please select at least one record');
      return;
    }

    try {
      await bulkUpdateMutation.mutateAsync({
        ids: Array.from(selectedIds),
        data,
      });
      toast.success(`Successfully updated ${selectedIds.size} record(s)`);
      setSelectedIds(new Set());
      setIsBulkUpdateModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update records');
    }
  };

  if (!modelName) {
    return <div className="p-6">No model selected</div>;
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

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{modelName}</h1>
          <p className="mt-2 text-sm text-gray-600">
            <span className="font-medium">{data?.meta.total || 0}</span> records
            {selectedIds.size > 0 && (
              <span className="ml-2">
                • <span className="font-medium text-sky-600">{selectedIds.size}</span> selected
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          {selectedIds.size > 0 && (
            <>
              <button
                onClick={() => setIsBulkUpdateModalOpen(true)}
                disabled={bulkUpdateMutation.isPending}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 transition-colors"
              >
                <PencilSquareIcon className="h-4 w-4 mr-2" />
                Update {selectedIds.size}
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                className="inline-flex items-center justify-center px-4 py-2 border border-red-300 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
              >
                <TrashIcon className="h-4 w-4 mr-2" />
                {bulkDeleteMutation.isPending ? 'Deleting...' : `Delete ${selectedIds.size}`}
              </button>
            </>
          )}
          <Link
            to={`/models/${modelName}/create`}
            className="inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-lg text-sm font-medium hover:from-pink-600 hover:to-rose-600 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 transition-all shadow-sm"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Create New
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={`Search ${modelName}...`}
        />
      </div>

      {/* Filters */}
      <FilterBar
        schema={modelSchema}
        filters={filters}
        onFiltersChange={setFilters}
      />

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
        <DataTable
          modelName={modelName}
          data={data?.data || []}
          schema={modelSchema}
          isLoading={isLoading}
          sort={sort}
          onSortChange={setSort}
          selectedIds={selectedIds}
          onSelectAll={handleSelectAll}
          onSelectOne={handleSelectOne}
          onImageClick={(url, title) => setImageViewer({ isOpen: true, url, title })}
        />
      </div>

      {/* Pagination */}
      {data && data.meta.total > limit && (
        <div className="mt-4">
          <Pagination
            currentPage={page}
            totalItems={data.meta.total}
            itemsPerPage={limit}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Bulk Update Modal */}
      {modelSchema && (
        <BulkUpdateModal
          isOpen={isBulkUpdateModalOpen}
          onClose={() => setIsBulkUpdateModalOpen(false)}
          onSubmit={handleBulkUpdate}
          schema={modelSchema}
          selectedCount={selectedIds.size}
          isLoading={bulkUpdateMutation.isPending}
        />
      )}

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
