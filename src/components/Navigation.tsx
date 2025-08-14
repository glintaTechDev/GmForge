'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Activity, Bot, Home, Database, Clock, CheckCircle, AlertCircle, Loader2, X } from 'lucide-react';
import { clsx } from 'clsx';
import ThemeToggle from './ThemeToggle';
import { useRequests } from '@/contexts/RequestContext';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'AI Creator', href: '/AIcreator', icon: Bot },
  { name: 'Health', href: '/health', icon: Activity },
  { name: 'Browse', href: '/browse', icon: Database }

];

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { requests, activeRequest, setActiveRequest, removeRequest } = useRequests();
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const hasActiveRequests = requests.some(req => req.status === 'generating' || req.status === 'pending');
    if (hasActiveRequests) {
      const interval = setInterval(() => {
        setCurrentTime(Date.now());
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [requests]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
      case 'generating':
        return <Loader2 className="w-3 h-3 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle className="w-3 h-3 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-3 h-3 text-red-500" />;
      default:
        return <Clock className="w-3 h-3 text-gray-400" />;
    }
  };

  const formatTime = (timestamp: number, status?: string) => {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (status === 'generating' || status === 'pending') {
      if (hours > 0) return `${hours}h ${minutes % 60}m`;
      if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
      return `${seconds}s`;
    }
    
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    if (seconds > 30) return `${seconds}s ago`;
    return 'Just now';
  };

  const truncateText = (text: string, maxLength: number = 30) => {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  return (
    <aside className="h-screen sticky top-0 border-r border-gray-200 bg-white">
      <div className="h-full flex flex-col">
        <div className="h-16 px-6 flex items-center border-b border-gray-200">
          <span className="text-xl font-bold tracking-tight text-gray-900">GMForge</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-6 space-y-6">
          <div>
            <ul className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                        isActive
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {requests.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 mb-3">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  AI Requests ({requests.length})
                </h3>
              </div>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className={clsx(
                      'group relative flex items-start gap-2 px-3 py-2 rounded-lg text-sm transition-all cursor-pointer',
                      activeRequest?.id === request.id
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-50'
                    )}
                    onClick={() => {
                      setActiveRequest(request.id);
                      if (pathname !== '/AIcreator') {
                        router.push('/AIcreator');
                      }
                    }}
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {getStatusIcon(request.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-1">
                        <span className="font-medium text-gray-900 capitalize text-xs">
                          {request.type.replace('-', ' ')}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatTime(request.startTime, request.status)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {truncateText(request.prompt)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRequest(request.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                      title="Remove request"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-600">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </aside>
  );
}
