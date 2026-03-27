import { useState, useRef, useCallback } from 'react';
import { useToast } from '../../hooks/useToast';

interface FileUploadWidgetProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  onBlur?: () => void;
  onRecordUpdate?: (record: Record<string, any>) => void;
  fieldName: string;
  modelName: string;
  recordId?: string | number;
  accept?: string[];
  maxSize?: number;
  disabled?: boolean;
  required?: boolean;
}

export function FileUploadWidget({
  value,
  onChange,
  onBlur,
  onRecordUpdate,
  fieldName,
  modelName,
  recordId,
  accept = ['*/*'],
  maxSize = 5 * 1024 * 1024, // 5MB default
  disabled = false
}: FileUploadWidgetProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const toast = useToast();

  // Validate file
  const validateFile = useCallback((file: File): string | null => {
    // Check file size
    if (file.size > maxSize) {
      return `File size exceeds maximum allowed size of ${formatBytes(maxSize)}`;
    }

    // Check MIME type
    if (!accept.includes('*/*')) {
      const isValid = accept.some(acceptType => {
        if (acceptType.endsWith('/*')) {
          const prefix = acceptType.replace('/*', '');
          return file.type.startsWith(prefix + '/');
        }
        return file.type === acceptType;
      });

      if (!isValid) {
        return `File type '${file.type}' is not allowed. Accepted types: ${accept.join(', ')}`;
      }
    }

    return null;
  }, [accept, maxSize]);

  // Handle file upload
  const handleUpload = useCallback(async (file: File) => {
    if (!recordId) {
      setError('Cannot upload file: Record ID is missing. Please save the record first.');
      toast.error('Please save the record before uploading files');
      return;
    }

    // Validate file
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    setError(null);
    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    // Track upload progress
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const progress = Math.round((e.loaded / e.total) * 100);
        setUploadProgress(progress);
      }
    });

    // Handle completion
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          // Handle both response formats: {success, data: {url}} or {success, data: {id, logoUrl, ...}}
          if (response.success && response.data) {
            const url = response.data.url || response.data.logoUrl || response.data[fieldName];
            if (url) {
              onChange(url);
              
              // If we have the full record data, update parent component with all fields
              if (onRecordUpdate && typeof response.data === 'object' && response.data.id) {
                onRecordUpdate(response.data);
              }
              
              toast.success('File uploaded successfully');
            } else {
              throw new Error('No URL in response');
            }
          } else {
            throw new Error('Invalid response format');
          }
        } catch (err) {
          console.error('Upload response parse error:', err, xhr.responseText);
          setError('Failed to parse server response');
          toast.error('Upload failed: Invalid response');
        }
      } else {
        try {
          const response = JSON.parse(xhr.responseText);
          setError(response.message || response.error || 'Upload failed');
          toast.error(response.message || response.error || 'Upload failed');
        } catch {
          setError('Upload failed');
          toast.error('Upload failed');
        }
      }
      setIsUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;
    });

    // Handle errors
    xhr.addEventListener('error', () => {
      setError('Network error occurred');
      toast.error('Network error occurred');
      setIsUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;
    });

    // Handle abort
    xhr.addEventListener('abort', () => {
      setError('Upload cancelled');
      toast.info('Upload cancelled');
      setIsUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;
    });

    // Send request
    const token = localStorage.getItem('admin_token');
    xhr.open('POST', `/api/admin/${modelName.toLowerCase()}s/${recordId}/upload/${fieldName}`);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.send(formData);
  }, [recordId, fieldName, modelName, validateFile, onChange, onRecordUpdate, toast]);

  // Handle file selection
  const handleFileSelect = useCallback((file: File) => {
    handleUpload(file);
  }, [handleUpload]);

  // Handle drag events
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  }, [disabled, isUploading]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled || isUploading) return;

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [disabled, isUploading, handleFileSelect]);

  // Handle click to browse
  const handleClick = useCallback(() => {
    if (!disabled && !isUploading) {
      fileInputRef.current?.click();
    }
  }, [disabled, isUploading]);

  // Handle file input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [handleFileSelect]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!recordId || !value) return;

    if (!confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch(
        `/api/admin/${modelName.toLowerCase()}s/${recordId}/upload/${fieldName}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          }
        }
      );

      const data = await response.json();
      
      if (response.ok && data.success) {
        onChange(null);
        
        // If we have the full record data, update parent component with all fields
        if (onRecordUpdate && data.data && typeof data.data === 'object' && data.data.id) {
          onRecordUpdate(data.data);
        }
        
        toast.success('File deleted successfully');
      } else {
        toast.error(data.message || data.error || 'Failed to delete file');
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Failed to delete file');
    }
  }, [recordId, value, fieldName, modelName, onChange, onRecordUpdate, toast]);

  // Handle cancel upload
  const handleCancelUpload = useCallback(() => {
    if (xhrRef.current) {
      xhrRef.current.abort();
    }
  }, []);

  // Format bytes to human-readable string
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Check if file is an image
  const isImage = (url: string): boolean => {
    return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url);
  };

  // Render file preview
  const renderPreview = () => {
    if (!value) return null;

    return (
      <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-start gap-4">
          {/* Preview */}
          <div className="flex-shrink-0">
            {isImage(value) ? (
              <img
                src={value}
                alt="Preview"
                className="w-24 h-24 object-cover rounded-lg border border-gray-300"
              />
            ) : (
              <div className="w-24 h-24 bg-gray-200 rounded-lg border border-gray-300 flex items-center justify-center">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>

          {/* File info and actions */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {value.split('/').pop()}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                View
              </a>
              {!disabled && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render upload area
  const renderUploadArea = () => {
    if (value && !isUploading) return null;

    return (
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center transition-all
          ${isDragging ? 'border-primary-500 bg-primary-50' : 'border-gray-300 bg-white'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary-400 hover:bg-gray-50'}
          ${isUploading ? 'pointer-events-none' : ''}
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        onBlur={onBlur}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={accept.join(',')}
          onChange={handleFileInputChange}
          disabled={disabled}
        />

        {isUploading ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center">
              <svg className="animate-spin h-12 w-12 text-primary-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">Uploading...</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">{uploadProgress}%</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCancelUpload();
              }}
              className="text-sm text-red-600 hover:text-red-700"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <div className="text-sm text-gray-600">
              <span className="font-semibold text-primary-600">Click to upload</span> or drag and drop
            </div>
            <p className="text-xs text-gray-500">
              {accept.includes('*/*') ? 'Any file type' : accept.join(', ')} (max {formatBytes(maxSize)})
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="file-upload-widget">
      {renderUploadArea()}
      {renderPreview()}
      {error && (
        <div className="mt-2 flex items-center gap-1 text-red-600">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-xs font-medium">{error}</span>
        </div>
      )}
    </div>
  );
}
