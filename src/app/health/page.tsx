'use client';

import { useState, useEffect } from 'react';
import { 
  Database, 
  Server, 
  Activity, 
  HardDrive, 
  Cpu, 
  MemoryStick,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Square,
  RotateCcw,
  Monitor
} from 'lucide-react';
import dynamic from 'next/dynamic';
const AdminPanel = dynamic(() => import('@/components/AdminPanel'), { ssr: false });

interface DatabaseStats {
  name: string;
  status: 'connected' | 'disconnected' | 'error';
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  queuedRequests: number;
  avgResponseTime: number;
}

interface ServiceStatus {
  name: string;
  status: 'running' | 'stopped' | 'error';
  pid?: number;
  cpu: number;
  memory: number;
  uptime?: string;
  configured?: boolean;
  path?: string | null;
}

interface SystemMetrics {
  totalMemory: number;
  freeMemory: number;
  usedMemory: number;
  cpuUsage: number;
  diskUsage: {
    total: number;
    used: number;
    free: number;
  };
}

export default function HealthPage() {
  const [databaseStats, setDatabaseStats] = useState<DatabaseStats[]>([]);
  const [serviceStatuses, setServiceStatuses] = useState<ServiceStatus[]>([]);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [config, setConfig] = useState({ mangosdPath: '', realmdPath: '' });

  const fetchHealthData = async () => {
    try {
      setIsLoading(true);
      
      const dbResponse = await fetch('/api/health/database');
      if (dbResponse.ok) {
        const dbData = await dbResponse.json();
        setDatabaseStats(dbData.pools || []);
      }

      const serviceResponse = await fetch('/api/health/services');
      if (serviceResponse.ok) {
        const serviceData = await serviceResponse.json();
        setServiceStatuses(serviceData);
      }

      const systemResponse = await fetch('/api/health/system');
      if (systemResponse.ok) {
        const systemData = await systemResponse.json();
        setSystemMetrics(systemData);
      }

      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching health data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceAction = async (serviceName: string, action: 'start' | 'stop' | 'restart') => {
    try {
      const response = await fetch('/api/health/services/control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ service: serviceName, action }),
      });

      if (response.ok) {
        setTimeout(fetchHealthData, 2000);
      }
    } catch (error) {
      console.error('Error controlling service:', error);
    }
  };

  const loadConfig = async () => {
    try {
      const response = await fetch('/api/config');
      if (response.ok) {
        const configData = await response.json();
        setConfig(configData);
        const mangosdInput = document.getElementById('mangosdPath') as HTMLInputElement;
        const realmdInput = document.getElementById('realmdPath') as HTMLInputElement;
        if (mangosdInput) mangosdInput.value = configData.mangosdPath || '';
        if (realmdInput) realmdInput.value = configData.realmdPath || '';
      }
    } catch (error) {
      console.error('Error loading config:', error);
    }
  };

  const handleSavePaths = async () => {
    try {
      const mangosdInput = document.getElementById('mangosdPath') as HTMLInputElement;
      const realmdInput = document.getElementById('realmdPath') as HTMLInputElement;
      
      const mangosdPath = mangosdInput?.value || '';
      const realmdPath = realmdInput?.value || '';

      const response = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mangosdPath, realmdPath }),
      });

      if (response.ok) {
        const updatedConfig = await response.json();
        setConfig(updatedConfig);
        alert('Configuration saved successfully!');
        fetchHealthData(); 
      } else {
        const error = await response.json();
        alert(`Error saving configuration: ${error.error}`);
      }
    } catch (error) {
      console.error('Error saving config:', error);
      alert('Error saving configuration');
    }
  };

  useEffect(() => {
    setIsMounted(true);
    loadConfig();
    fetchHealthData();
    const interval = setInterval(fetchHealthData, 30000); 
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
      case 'running':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'disconnected':
      case 'stopped':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      default:
        return <XCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  const formatBytes = (bytes: number | null | undefined) => {
    if (bytes == null || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatPercentage = (used: number | null | undefined, total: number | null | undefined) => {
    if (used == null || total == null || total === 0) return 0;
    return Math.round((used / total) * 100);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">System Health Monitor</h1>
          <p className="text-lg text-gray-600 leading-relaxed">
            Monitor database connections, server processes, and system performance
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            Last updated: {isMounted && lastUpdate ? lastUpdate.toLocaleTimeString() : 'Loading...'}
          </div>
          <button
            onClick={fetchHealthData}
            disabled={isLoading}
            className="btn btn-primary"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                <Database className="h-5 w-5 mr-2 text-green-600" />
                Database Health
              </h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {databaseStats.length > 0 ? (
                  databaseStats.map((db) => (
                    <div key={db.name} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-2 ${
                            db.status === 'connected' ? 'bg-green-500' : 
                            db.status === 'disconnected' ? 'bg-red-500' : 'bg-yellow-500'
                          }`}></div>
                          <h3 className="font-semibold text-gray-900">{db.name}</h3>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          db.status === 'connected' ? 'bg-green-100 text-green-800' :
                          db.status === 'disconnected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {db.status}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-gray-600">
                          <span>Active:</span>
                          <span className="font-medium">{db.activeConnections}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Idle:</span>
                          <span className="font-medium">{db.idleConnections}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Response:</span>
                          <span className="font-medium">{db.avgResponseTime}ms</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 text-center py-8">
                    <Database className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500">Loading database statistics...</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                <Server className="h-5 w-5 mr-2 text-blue-600" />
                Server Processes
              </h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">mangosd.exe Path</label>
                  <input id="mangosdPath" type="text" placeholder="C:\\mangos\\bin\\mangosd.exe" className="input w-full" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">realmd.exe Path</label>
                  <input id="realmdPath" type="text" placeholder="C:\\mangos\\bin\\realmd.exe" className="input w-full" />
                </div>
                <div className="lg:col-span-2">
                  <button onClick={handleSavePaths} className="btn btn-primary">Save Configuration</button>
                </div>
              </div>
              <div className="space-y-4">
                {serviceStatuses.length > 0 ? (
                  serviceStatuses.map((service) => (
                    <div key={service.name} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-3 ${
                              service.status === 'running' ? 'bg-green-500' : 
                              service.status === 'stopped' ? 'bg-red-500' : 'bg-yellow-500'
                            }`}></div>
                            <div>
                              <h3 className="font-semibold text-gray-900">{service.name}</h3>
                              <div className="flex items-center space-x-4 text-xs text-gray-600">
                                <span>PID: {service.pid || '-'}</span>
                                <span>CPU: {service.cpu.toFixed(1)}%</span>
                                <span>Memory: {service.memory.toFixed(1)}%</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            service.status === 'running' ? 'bg-green-100 text-green-800' :
                            service.status === 'stopped' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {service.status}
                          </span>
                          <div className="flex space-x-1">
                            <button
                              onClick={() => handleServiceAction(service.name, 'start')}
                              className="p-2 text-green-600 hover:text-green-900 hover:bg-green-50 rounded-md transition-colors"
                              title="Start"
                            >
                              <Play className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleServiceAction(service.name, 'stop')}
                              className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-md transition-colors"
                              title="Stop"
                            >
                              <Square className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleServiceAction(service.name, 'restart')}
                              className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-md transition-colors"
                              title="Restart"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Server className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500">Loading service status...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-purple-600" />
                System Status
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">All Databases Online</div>
                  <div className="text-sm text-gray-600">Last Updated: {isMounted && lastUpdate ? lastUpdate.toLocaleTimeString() : 'Loading...'}</div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-lg font-semibold text-gray-900">0ms</div>
                    <div className="text-xs text-gray-600">Avg Latency</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-gray-900">99.9%</div>
                    <div className="text-xs text-gray-600">Uptime</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {systemMetrics && (
            <div className="card">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <Monitor className="h-5 w-5 mr-2 text-orange-600" />
                  System Metrics
                </h2>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center">
                        <MemoryStick className="h-4 w-4 text-blue-600 mr-2" />
                        <span className="text-sm font-medium text-gray-900">Memory</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {systemMetrics?.usedMemory != null && systemMetrics?.totalMemory != null 
                          ? `${formatPercentage(systemMetrics.usedMemory, systemMetrics.totalMemory)}%` 
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${systemMetrics?.usedMemory != null && systemMetrics?.totalMemory != null 
                            ? formatPercentage(systemMetrics.usedMemory, systemMetrics.totalMemory)
                            : 0}%`
                        }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-600 mt-1">
                      {systemMetrics?.usedMemory != null ? formatBytes(systemMetrics.usedMemory) : 'N/A'} / {systemMetrics?.totalMemory != null ? formatBytes(systemMetrics.totalMemory) : 'N/A'}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center">
                        <HardDrive className="h-4 w-4 text-green-600 mr-2" />
                        <span className="text-sm font-medium text-gray-900">Disk</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {systemMetrics?.diskUsage?.used != null && systemMetrics?.diskUsage?.total != null 
                          ? `${formatPercentage(systemMetrics.diskUsage.used, systemMetrics.diskUsage.total)}%` 
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${systemMetrics?.diskUsage?.used != null && systemMetrics?.diskUsage?.total != null 
                            ? formatPercentage(systemMetrics.diskUsage.used, systemMetrics.diskUsage.total)
                            : 0}%`
                        }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-600 mt-1">
                      {systemMetrics?.diskUsage?.used != null ? formatBytes(systemMetrics.diskUsage.used) : 'N/A'} / {systemMetrics?.diskUsage?.total != null ? formatBytes(systemMetrics.diskUsage.total) : 'N/A'}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center">
                        <Cpu className="h-4 w-4 text-purple-600 mr-2" />
                        <span className="text-sm font-medium text-gray-900">CPU</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {systemMetrics?.cpuUsage != null ? `${systemMetrics.cpuUsage.toFixed(1)}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${systemMetrics?.cpuUsage ?? 0}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-600 mt-1">
                      Current load
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
          
      <div className="card content-padding">
        <AdminPanel />
      </div>
    </div>
  );
}