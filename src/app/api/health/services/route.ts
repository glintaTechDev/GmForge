import { NextResponse } from 'next/server';
import { systemMonitor } from '@/lib/system';
import { getExecutablePath } from '@/lib/config';

export async function GET() {
  try {
    const services = ['mangosd', 'realmd'] as const;
    const statuses = [];

    for (const serviceName of services) {
      const processInfo = await systemMonitor.getProcessInfo(serviceName);
      const exePath = getExecutablePath(serviceName);
      
      statuses.push({
        name: serviceName,
        status: processInfo?.status || 'stopped',
        pid: processInfo?.pid || undefined,
        cpu: processInfo?.cpu || 0,
        memory: processInfo?.memory || 0,
        configured: Boolean(exePath),
        path: exePath || null,
        uptime: processInfo?.status === 'running' ? '1h 30m' : undefined, // Mock uptime for now
      });
    }

    return NextResponse.json(statuses);
  } catch (error) {
    console.error('Service status check error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch service status' },
      { status: 500 }
    );
  }
}
