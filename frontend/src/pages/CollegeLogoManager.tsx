import { useState } from 'react';
import { useToastContext } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/Common/LoadingSpinner';
import {
  PhotoIcon,
  ArrowUpTrayIcon,
  LinkIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';

interface College {
  id: number;
  name: string;
  domain: string;
  fullDomain: string;
  logoUrl: string | null;
  logoStatus: string;
  logoSource: string | null;
}

interface CollegeLogoManagerProps {
  college: College;
  onUpdate: (college: College) => void;
  onClose: () => void;
}

export function CollegeLogoManager({ college, onUpdate, onClose }: CollegeLogoManagerProps) {
  const toast = useToastContext();
  const [uploadMethod, setUploadMethod] = useState<'url' | 'upload' | 'scrape'>('url');
  const [logoUrl, setLogoUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(college.logoUrl);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUrlSubmit = async () => {
    if (!logoUrl) {
      toast.error('Please enter a logo URL');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/colleges/${college.id}/logo-url`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoUrl, uploadedBy: 1 })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Logo URL updated successfully');
        onUpdate(data.college);
        onClose();
      } else {
        toast.error(data.error || 'Failed to update logo URL');
      }
    } catch (error) {
      toast.error('Failed to update logo URL');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      formData.append('uploadedBy', '1');

      const response = await fetch(`/api/colleges/${college.id}/upload-logo`, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Logo uploaded successfully');
        onUpdate(data.college);
        onClose();
      } else {
        toast.error(data.error || 'Failed to upload logo');
      }
    } catch (error) {
      toast.error('Failed to upload logo');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScrapeLogo = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/colleges/${college.id}/scrape-logo`, {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Logo scraping initiated. This may take a few moments.');
        // Refresh college data after a delay
        setTimeout(() => {
          window.location.reload();
        }, 3000);
      } else {
        toast.error(data.error || 'Failed to scrape logo');
      }
    } catch (error) {
      toast.error('Failed to scrape logo');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Manage College Logo</h2>
              <p className="text-sm text-gray-600 mt-1">{college.name}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircleIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Current Logo Preview */}
          {previewUrl && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-700 mb-2">Current Logo:</p>
              <div className="flex items-center gap-4">
                <img 
                  src={previewUrl} 
                  alt={college.name}
                  className="w-32 h-32 object-contain border rounded bg-white"
                  onError={() => setPreviewUrl(null)}
                />
                <div className="text-sm text-gray-600">
                  <p><span className="font-medium">Status:</span> {college.logoStatus}</p>
                  {college.logoSource && (
                    <p><span className="font-medium">Source:</span> {college.logoSource}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Upload Method Selector */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setUploadMethod('url')}
              className={`flex-1 px-4 py-3 rounded-lg border-2 transition-colors ${
                uploadMethod === 'url' 
                  ? 'border-primary-600 bg-primary-50 text-primary-700' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <LinkIcon className="h-5 w-5 mx-auto mb-1" />
              <span className="text-sm font-medium">Enter URL</span>
            </button>
            <button
              onClick={() => setUploadMethod('upload')}
              className={`flex-1 px-4 py-3 rounded-lg border-2 transition-colors ${
                uploadMethod === 'upload' 
                  ? 'border-primary-600 bg-primary-50 text-primary-700' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <ArrowUpTrayIcon className="h-5 w-5 mx-auto mb-1" />
              <span className="text-sm font-medium">Upload File</span>
            </button>
            <button
              onClick={() => setUploadMethod('scrape')}
              className={`flex-1 px-4 py-3 rounded-lg border-2 transition-colors ${
                uploadMethod === 'scrape' 
                  ? 'border-primary-600 bg-primary-50 text-primary-700' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <ArrowPathIcon className="h-5 w-5 mx-auto mb-1" />
              <span className="text-sm font-medium">Auto Scrape</span>
            </button>
          </div>

          {/* URL Input Method */}
          {uploadMethod === 'url' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="logoUrl" className="block text-sm font-medium text-gray-700 mb-2">
                  Logo URL
                </label>
                <input
                  type="url"
                  id="logoUrl"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="input w-full"
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Enter the direct URL to the logo image
                </p>
              </div>
              <button
                onClick={handleUrlSubmit}
                disabled={loading || !logoUrl}
                className="btn-primary w-full"
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircleIcon className="h-5 w-5 mr-2" />
                    Save Logo URL
                  </>
                )}
              </button>
            </div>
          )}

          {/* File Upload Method */}
          {uploadMethod === 'upload' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Logo Image
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary-400 transition-colors">
                  <div className="space-y-1 text-center">
                    <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none"
                      >
                        <span>Upload a file</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={handleFileChange}
                          disabled={loading}
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">
                      PNG, JPG, WebP up to 5MB
                    </p>
                  </div>
                </div>
                {file && (
                  <p className="mt-2 text-sm text-gray-600">
                    Selected: <span className="font-medium">{file.name}</span> ({(file.size / 1024).toFixed(2)} KB)
                  </p>
                )}
              </div>
              <button
                onClick={handleFileUpload}
                disabled={loading || !file}
                className="btn-primary w-full"
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Uploading...</span>
                  </>
                ) : (
                  <>
                    <ArrowUpTrayIcon className="h-5 w-5 mr-2" />
                    Upload Logo
                  </>
                )}
              </button>
            </div>
          )}

          {/* Auto Scrape Method */}
          {uploadMethod === 'scrape' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Automatic Logo Scraping</span>
                  <br />
                  The system will automatically search for the college logo from multiple sources:
                </p>
                <ul className="mt-2 text-sm text-blue-700 list-disc list-inside space-y-1">
                  <li>Clearbit Logo API</li>
                  <li>Google Favicon Service</li>
                  <li>DuckDuckGo Icons</li>
                  <li>Domain Favicon</li>
                </ul>
                <p className="mt-2 text-xs text-blue-600">
                  Domain: <span className="font-mono">{college.fullDomain}</span>
                </p>
              </div>
              <button
                onClick={handleScrapeLogo}
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Scraping...</span>
                  </>
                ) : (
                  <>
                    <ArrowPathIcon className="h-5 w-5 mr-2" />
                    Start Auto Scraping
                  </>
                )}
              </button>
            </div>
          )}

          {/* Cancel Button */}
          <div className="mt-6 pt-4 border-t">
            <button
              onClick={onClose}
              disabled={loading}
              className="btn-secondary w-full"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
