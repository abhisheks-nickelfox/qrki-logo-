import { useParams, Link } from 'react-router-dom';
import { UserCircleIcon, Cog6ToothIcon, ArrowRightOnRectangleIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useRef, useEffect } from 'react';

export function Header() {
  const { modelName } = useParams();
  const { user, isAuthenticated, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
  };

  return (
    <header className="h-16 glass border-b border-pink-100/50 flex items-center px-4 lg:px-8 sticky top-0 z-40">
      <div className="flex-1 ml-12 lg:ml-0">
        {modelName && (
          <div>
            <h2 className="text-xl font-semibold text-gradient">{modelName}</h2>
            <p className="text-gray-500 text-xs">Manage records</p>
          </div>
        )}
      </div>
      
      <div className="flex items-center space-x-3">
        {/* Settings */}
        <Link 
          to="/settings" 
          className="p-2 text-pink-600 hover:text-pink-700 hover:bg-pink-50 rounded-lg transition-all"
          title="Settings"
        >
          <Cog6ToothIcon className="h-5 w-5" />
        </Link>
        
        {/* User Menu with Dropdown */}
        {isAuthenticated && user ? (
          <div className="relative pl-3 border-l border-pink-200" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center space-x-2 hover:bg-pink-50 rounded-lg p-2 transition-all"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.username}</p>
                <p className="text-xs text-gray-500">{user.role?.replace('_', ' ')}</p>
              </div>
              <div className="p-1 text-gray-600 rounded-full">
                <UserCircleIcon className="h-8 w-8" />
              </div>
              <ChevronDownIcon className="h-4 w-4 text-gray-400" />
            </button>

            {/* Dropdown Menu */}
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-48 glass rounded-xl shadow-xl border border-pink-100 py-1 z-50 animate-fade-in">
                <Link
                  to="/profile"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-pink-50 transition-colors"
                >
                  <UserCircleIcon className="h-5 w-5 mr-3 text-pink-400" />
                  Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-pink-50 transition-colors"
                >
                  <Cog6ToothIcon className="h-5 w-5 mr-3 text-pink-400" />
                  Settings
                </Link>
                <div className="border-t border-pink-100 my-1"></div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3" />
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link 
            to="/profile" 
            className="flex items-center space-x-2 pl-3 border-l border-gray-200"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">Admin</p>
              <p className="text-xs text-gray-500">Super Admin</p>
            </div>
            <div className="p-1 text-gray-600 hover:text-gray-900 rounded-full transition-colors">
              <UserCircleIcon className="h-8 w-8" />
            </div>
          </Link>
        )}
      </div>
    </header>
  );
}
