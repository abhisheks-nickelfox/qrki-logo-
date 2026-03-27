import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../contexts/AdminContext';
import {
  ExclamationTriangleIcon,
  PhotoIcon,
  PencilSquareIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';

interface College {
  id: number;
  name: string;
  domain: string;
  logoStatus: string;
  logoUrl: string | null;
  isActive: boolean;
}

export function NotFoundLogos() {
  const { apiClient } = useAdmin();
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchNotFoundColleges();
  }, []);

  const fetchNotFoundColleges = async () => {
    try {
      setLoading(true);
      
      // Fetch all colleges in batches
      let allColleges: any[] = [];
      let offset = 0;
      const limit = 200;
      let hasMore = true;
      
      while (hasMore) {
        const response = await apiClient.list('College', { limit, offset });
        const batch = response.data || [];
        allColleges = [...allColleges, ...batch];
        hasMore = batch.length === limit;
        offset += limit;
        if (offset > 10000) break;
      }
      
      // Filter for not_found status
      const notFoundColleges = allColleges.filter(
        (c: any) => c.logoStatus === 'not_found'
      );
      
      setColleges(notFoundColleges);
    } catch (error) {
      console.error('Failed to fetch not found colleges:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredColleges = colleges.filter((college) =>
    college.name.toLowerCase().includes(search.toLowerCase()) ||
    college.domain.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading colleges...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-pink-100">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center mb-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 mr-4">
                  <ExclamationTriangleIcon className="h-12 w-12 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold mb-2">Logos Not Found</h1>
                  <p className="text-amber-100 text-lg">
                    {colleges.length} college{colleges.length !== 1 ? 's' : ''} need manual logo upload
                  </p>
                </div>
              </div>
            </div>
            <Link
              to="/college-dashboard"
              className="bg-white text-amber-600 px-6 py-3 rounded-lg font-semibold hover:bg-amber-50 transition-colors shadow-lg"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Banner */}
        <div className="mb-6 bg-amber-50 border-2 border-amber-200 rounded-xl p-6">
          <div className="flex items-start">
            <ExclamationTriangleIcon className="h-6 w-6 text-amber-600 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-amber-900 mb-2">
                Manual Upload Required
              </h3>
              <p className="text-amber-800 text-sm mb-3">
                These colleges don't have logos because our automatic scraper couldn't find them. 
                You can manually upload logos for these colleges by clicking the "Edit" button.
              </p>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center text-amber-700">
                  <PhotoIcon className="h-4 w-4 mr-1" />
                  <span>Upload via Edit page</span>
                </div>
                <div className="flex items-center text-amber-700">
                  <PencilSquareIcon className="h-4 w-4 mr-1" />
                  <span>Auto-approved after upload</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by college name or domain..."
              className="w-full pl-12 pr-4 py-3 border-2 border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Colleges List */}
        {filteredColleges.length === 0 ? (
          <div className="bg-white rounded-xl border-2 border-gray-200 p-12 text-center">
            <PhotoIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {search ? 'No colleges found' : 'All logos uploaded!'}
            </h3>
            <p className="text-gray-600">
              {search
                ? 'Try a different search term'
                : 'Great job! All colleges have logos.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredColleges.map((college) => (
              <div
                key={college.id}
                className="bg-white rounded-xl border-2 border-amber-200 p-6 hover:shadow-lg hover:scale-105 transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {college.name}
                    </h3>
                    <p className="text-sm text-gray-600">{college.domain}</p>
                  </div>
                  <div className="bg-amber-100 rounded-lg p-2">
                    <ExclamationTriangleIcon className="h-5 w-5 text-amber-600" />
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex items-center text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    <PhotoIcon className="h-4 w-4 mr-2" />
                    <span>Logo not found</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link
                    to={`/models/College/${college.id}/edit`}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-lg text-sm font-medium hover:from-pink-600 hover:to-rose-600 transition-all shadow-sm"
                  >
                    <PencilSquareIcon className="h-4 w-4 mr-2" />
                    Upload Logo
                  </Link>
                  <Link
                    to={`/models/College/${college.id}`}
                    className="px-4 py-2 border-2 border-pink-200 text-pink-600 rounded-lg text-sm font-medium hover:bg-pink-50 transition-colors"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary */}
        {filteredColleges.length > 0 && (
          <div className="mt-8 bg-white rounded-xl border-2 border-pink-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {filteredColleges.length} College{filteredColleges.length !== 1 ? 's' : ''} Shown
                </h3>
                <p className="text-sm text-gray-600">
                  Click "Upload Logo" to add logos for these colleges
                </p>
              </div>
              <Link
                to="/models/College"
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-lg font-semibold hover:from-pink-600 hover:to-rose-600 transition-all shadow-sm"
              >
                View All Colleges
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
