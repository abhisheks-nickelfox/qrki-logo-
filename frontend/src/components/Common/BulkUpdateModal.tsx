import { useState, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { FormField } from '../Form/FormField';
import type { ModelSchema } from '../../types';

interface BulkUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void;
  schema: ModelSchema;
  selectedCount: number;
  isLoading?: boolean;
}

export function BulkUpdateModal({
  isOpen,
  onClose,
  onSubmit,
  schema,
  selectedCount,
  isLoading = false,
}: BulkUpdateModalProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());

  // Get updatable fields (exclude id, createdAt, updatedAt)
  const updatableFields = Object.entries(schema.fields).filter(
    ([name, field]) =>
      !field.primaryKey &&
      !field.autoIncrement &&
      name !== 'createdAt' &&
      name !== 'updatedAt'
  );

  const handleFieldToggle = (fieldName: string) => {
    const newSelected = new Set(selectedFields);
    if (newSelected.has(fieldName)) {
      newSelected.delete(fieldName);
      const newData = { ...formData };
      delete newData[fieldName];
      setFormData(newData);
    } else {
      newSelected.add(fieldName);
    }
    setSelectedFields(newSelected);
  };

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedFields.size === 0) {
      return;
    }

    // Only submit data for selected fields
    const dataToSubmit: Record<string, any> = {};
    selectedFields.forEach((field) => {
      dataToSubmit[field] = formData[field];
    });

    onSubmit(dataToSubmit);
  };

  const handleClose = () => {
    setFormData({});
    setSelectedFields(new Set());
    onClose();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-lg bg-white shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                  <Dialog.Title className="text-lg font-semibold text-gray-900">
                    Bulk Update {selectedCount} Record{selectedCount !== 1 ? 's' : ''}
                  </Dialog.Title>
                  <button
                    onClick={handleClose}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit}>
                  <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
                    <p className="text-sm text-gray-600 mb-4">
                      Select the fields you want to update and provide new values. Only selected fields will be updated.
                    </p>

                    <div className="space-y-4">
                      {updatableFields.map(([fieldName, fieldSchema]) => (
                        <div key={fieldName} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-start">
                            <input
                              type="checkbox"
                              id={`field-${fieldName}`}
                              checked={selectedFields.has(fieldName)}
                              onChange={() => handleFieldToggle(fieldName)}
                              className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div className="ml-3 flex-1">
                              <label
                                htmlFor={`field-${fieldName}`}
                                className="block text-sm font-medium text-gray-700 mb-2 cursor-pointer"
                              >
                                {fieldName}
                                {fieldSchema.allowNull === false && (
                                  <span className="text-red-500 ml-1">*</span>
                                )}
                              </label>
                              {selectedFields.has(fieldName) && (
                                <FormField
                                  name={fieldName}
                                  label={fieldName}
                                  fieldSchema={fieldSchema}
                                  value={formData[fieldName]}
                                  onChange={(value) => handleFieldChange(fieldName, value)}
                                  error={undefined}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {updatableFields.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-8">
                        No updatable fields available
                      </p>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 bg-gray-50">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="btn-secondary"
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={isLoading || selectedFields.size === 0}
                    >
                      {isLoading ? 'Updating...' : `Update ${selectedCount} Record${selectedCount !== 1 ? 's' : ''}`}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
