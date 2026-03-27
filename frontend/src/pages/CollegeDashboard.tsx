import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../contexts/AdminContext';
import {
  AcademicCapIcon,
  CheckCircleIcon,
  XCircleIcon,
  QuestionMarkCircleIcon,
  ClockIcon,
  PhotoIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';

interface CollegeStats {
  total: number;
  logoFound: number;
  logoNotFound: number;
  logoApproved: number;
  logoNotApproved: number;
  logoPending: number;
  logoManual: number;
  logoVerified: number;
  activeColleges: number;
}

export function CollegeDashboard() {
  const { apiClient } = useAdmin();
  const [stats, setStats] = useState<CollegeStats>({
    total: 0,
    logoFound: 0,
    logoNotFound: 0,
    logoApproved: 0,
    logoNotApproved: 0,
    logoPending: 0,
    logoManual: 0,
    logoVerified: 0,
    activeColleges: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      
      console.log('🔍 Fetching college statistics...');
      
      // Fetch colleges with server's max limit (200)
      let allColleges: any[] = [];
      let offset = 0;
      const limit = 200; // Server's max page size
      let hasMore = true;
      
      // Fetch all colleges in batches
      while (hasMore) {
        console.log(`� Fetching batch: offset=${offset}, limit=${limit}`);
        const response = await apiClient.list('College', { limit, offset });
        
        const colleges = response.data || [];
        allColleges = [...allColleges, ...colleges];
        
        console.log(`✅ Fetched ${colleges.length} colleges (total so far: ${allColleges.length})`);
        
        // Check if there are more colleges to fetch
        hasMore = colleges.length === limit;
        offset += limit;
        
        // Safety check to prevent infinite loop
        if (offset > 10000) {
          console.warn('⚠️ Safety limit reached, stopping fetch');
          break;
        }
      }
      
      console.log('✅ All colleges fetched:', allColleges.length);

      // Calculate statistics
      const total = allColleges.length;
      const logoFound = allColleges.filter((c: any) => c.logoStatus === 'found').length;
      const logoNotFound = allColleges.filter((c: any) => c.logoStatus === 'not_found').length;
      const logoApproved = allColleges.filter((c: any) => c.logoApproved === true).length;
      const logoNotApproved = allColleges.filter((c: any) => c.logoApproved === false).length;
      const logoPending = allColleges.filter((c: any) => c.logoStatus === 'pending').length;
      const logoManual = allColleges.filter((c: any) => c.logoStatus === 'manual').length;
      const logoVerified = allColleges.filter((c: any) => c.logoStatus === 'verified').length;
      const activeColleges = allColleges.filter((c: any) => c.isActive === true).length;

      console.log('📈 Statistics calculated:', {
        total,
        logoFound,
        logoNotFound,
        logoApproved,
        logoNotApproved,
        logoPending,
        logoManual,
        logoVerified,
        activeColleges,
      });

      setStats({
        total,
        logoFound,
        logoNotFound,
        logoApproved,
        logoNotApproved,
        logoPending,
        logoManual,
        logoVerified,
        activeColleges,
      });
    } catch (error: any) {
      console.error('❌ Failed to fetch college stats:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      
      // Set empty stats on error
      setStats({
        total: 0,
        logoFound: 0,
        logoNotFound: 0,
        logoApproved: 0,
        logoNotApproved: 0,
        logoPending: 0,
        logoManual: 0,
        logoVerified: 0,
        activeColleges: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ 
    title, 
    value, 
    icon, 
    color, 
    description,
    link 
  }: { 
    title: string; 
    value: number; 
    icon: React.ReactNode; 
    color: string; 
    description?: string;
    link?: string;
  }) => {
    const colorClasses = {
      pink: 'bg-pink-50 border-pink-200 text-pink-600',
      rose: 'bg-rose-50 border-rose-200 text-rose-600',
      green: 'bg-green-50 border-green-200 text-green-600',
      red: 'bg-red-50 border-red-200 text-red-600',
      amber: 'bg-amber-50 border-amber-200 text-amber-600',
      purple: 'bg-purple-50 border-purple-200 text-purple-600',
      blue: 'bg-blue-50 border-blue-200 text-blue-600',
      indigo: 'bg-indigo-50 border-indigo-200 text-indigo-600',
    };

    const bgColor = colorClasses[color as keyof typeof colorClasses] || colorClasses.pink;

    const content = (
      <div className={`rounded-xl border-2 p-6 transition-all duration-200 hover:shadow-lg hover:scale-105 ${bgColor.split(' ')[0]} ${bgColor.split(' ')[1]}`}>
        <div className="flex items-center justify-between mb-4">
          <div className={`p-3 rounded-lg ${bgColor}`}>
            {icon}
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-gray-900">{value}</div>
          </div>
        </div>
        <h3 className="text-sm font-semibold text-gray-700 mb-1">{title}</h3>
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}
      </div>
    );

    if (link) {
      return <Link to={link}>{content}</Link>;
    }

    return content;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading college statistics...</p>
        </div>
      </div>
    );
  }

  const approvalRate = stats.total > 0 ? ((stats.logoApproved / stats.total) * 100).toFixed(1) : '0';
  const foundRate = stats.total > 0 ? ((stats.logoFound / stats.total) * 100).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-pink-100">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center mb-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 mr-4">
                  <AcademicCapIcon className="h-12 w-12 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold mb-2">College Dashboard</h1>
                  <p className="text-pink-100 text-lg">Comprehensive overview of all colleges and logos</p>
                </div>
              </div>
            </div>
            <Link
              to="/models/College"
              className="bg-white text-pink-600 px-6 py-3 rounded-lg font-semibold hover:bg-pink-50 transition-colors shadow-lg"
            >
              View All Colleges
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📊 Key Metrics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Colleges"
              value={stats.total}
              icon={<AcademicCapIcon className="h-6 w-6" />}
              color="pink"
              description="All colleges in database"
              link="/models/College"
            />
            <StatCard
              title="Active Colleges"
              value={stats.activeColleges}
              icon={<CheckCircleIcon className="h-6 w-6" />}
              color="green"
              description="Currently active"
            />
            <StatCard
              title="Approval Rate"
              value={parseFloat(approvalRate)}
              icon={<ArrowTrendingUpIcon className="h-6 w-6" />}
              color="purple"
              description={`${approvalRate}% logos approved`}
            />
            <StatCard
              title="Discovery Rate"
              value={parseFloat(foundRate)}
              icon={<ChartBarIcon className="h-6 w-6" />}
              color="blue"
              description={`${foundRate}% logos found`}
            />
          </div>
        </div>

        {/* Logo Status Overview */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">🎨 Logo Status Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Logos Found"
              value={stats.logoFound}
              icon={<PhotoIcon className="h-6 w-6" />}
              color="green"
              description="Scraped successfully"
            />
            <StatCard
              title="Not Found"
              value={stats.logoNotFound}
              icon={<XCircleIcon className="h-6 w-6" />}
              color="red"
              description="Need manual upload"
            />
            <StatCard
              title="Pending"
              value={stats.logoPending}
              icon={<ClockIcon className="h-6 w-6" />}
              color="amber"
              description="Awaiting scraping"
            />
            <StatCard
              title="Manual Upload"
              value={stats.logoManual}
              icon={<PhotoIcon className="h-6 w-6" />}
              color="purple"
              description="Admin uploaded"
            />
          </div>
        </div>

        {/* Approval Status */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">✅ Approval Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Approved Logos"
              value={stats.logoApproved}
              icon={<CheckCircleIcon className="h-6 w-6" />}
              color="green"
              description="Ready for public use"
            />
            <StatCard
              title="Not Approved"
              value={stats.logoNotApproved}
              icon={<QuestionMarkCircleIcon className="h-6 w-6" />}
              color="rose"
              description="Awaiting review"
              link="/logo-approvals"
            />
            <StatCard
              title="Verified"
              value={stats.logoVerified}
              icon={<CheckCircleIcon className="h-6 w-6" />}
              color="indigo"
              description="Admin verified"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">⚡ Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link
              to="/logo-approvals"
              className="bg-white rounded-xl border-2 border-pink-200 p-6 hover:shadow-lg hover:scale-105 transition-all duration-200"
            >
              <div className="flex items-center mb-3">
                <div className="bg-pink-100 rounded-lg p-3 mr-3">
                  <CheckCircleIcon className="h-6 w-6 text-pink-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Review Logos</h3>
                  <p className="text-sm text-gray-600">{stats.logoNotApproved} pending approval</p>
                </div>
              </div>
            </Link>

            <Link
              to="/models/College/create"
              className="bg-white rounded-xl border-2 border-green-200 p-6 hover:shadow-lg hover:scale-105 transition-all duration-200"
            >
              <div className="flex items-center mb-3">
                <div className="bg-green-100 rounded-lg p-3 mr-3">
                  <AcademicCapIcon className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Add College</h3>
                  <p className="text-sm text-gray-600">Create new college entry</p>
                </div>
              </div>
            </Link>

            <Link
              to="/models/College"
              className="bg-white rounded-xl border-2 border-blue-200 p-6 hover:shadow-lg hover:scale-105 transition-all duration-200"
            >
              <div className="flex items-center mb-3">
                <div className="bg-blue-100 rounded-lg p-3 mr-3">
                  <ChartBarIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Manage All</h3>
                  <p className="text-sm text-gray-600">View and edit colleges</p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Status Breakdown Chart */}
        <div className="bg-white rounded-xl border-2 border-pink-200 p-6 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">📈 Status Breakdown</h2>
          <div className="space-y-4">
            <StatusBar
              label="Logos Found"
              value={stats.logoFound}
              total={stats.total}
              color="bg-green-500"
            />
            <StatusBar
              label="Not Found"
              value={stats.logoNotFound}
              total={stats.total}
              color="bg-red-500"
            />
            <StatusBar
              label="Approved"
              value={stats.logoApproved}
              total={stats.total}
              color="bg-blue-500"
            />
            <StatusBar
              label="Pending Approval"
              value={stats.logoNotApproved}
              total={stats.total}
              color="bg-amber-500"
            />
            <StatusBar
              label="Manual Upload"
              value={stats.logoManual}
              total={stats.total}
              color="bg-purple-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar({ 
  label, 
  value, 
  total, 
  color 
}: { 
  label: string; 
  value: number; 
  total: number; 
  color: string;
}) {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm font-semibold text-gray-900">
          {value} ({percentage.toFixed(1)}%)
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-500 rounded-full`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
