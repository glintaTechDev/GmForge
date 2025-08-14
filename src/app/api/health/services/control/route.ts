import { NextResponse } from 'next/server';
import { systemMonitor } from '@/lib/system';
import { updateConfig, validateExecutable } from '@/lib/config';

export async function POST(request: Request) {
  try {
    const { service, action, paths } = await request.json();

    if (!service || !action) {
      return NextResponse.json(
        { error: 'Service and action are required' },
        { status: 400 }
      );
    }

    if (!['start', 'stop', 'restart', 'savePaths'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be start, stop, restart, or savePaths' },
        { status: 400 }
      );
    }

    let success = false;

    switch (action) {
      case 'start':
        success = await systemMonitor.startService(service);
        break;
      case 'stop':
        success = await systemMonitor.stopService(service);
        break;
      case 'restart':
        success = await systemMonitor.restartService(service);
        break;
      case 'savePaths': {
        if (!paths || typeof paths !== 'object') {
          return NextResponse.json({ error: 'paths is required' }, { status: 400 });
        }
        const update: any = {};
        if (paths.mangosdPath) {
          if (!validateExecutable(paths.mangosdPath)) {
            return NextResponse.json({ error: 'Invalid mangosd.exe path' }, { status: 400 });
          }
          update.mangosdPath = paths.mangosdPath;
        }
        if (paths.realmdPath) {
          if (!validateExecutable(paths.realmdPath)) {
            return NextResponse.json({ error: 'Invalid realmd.exe path' }, { status: 400 });
          }
          update.realmdPath = paths.realmdPath;
        }
        updateConfig(update);
        success = true;
        break;
      }
    }

    if (success) {
      return NextResponse.json({ 
        message: `Successfully ${action} ${service}`,
        success: true 
      });
    } else {
      return NextResponse.json(
        { error: `Failed to ${action} ${service}` },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Service control error:', error);
    return NextResponse.json(
      { error: 'Failed to control service' },
      { status: 500 }
    );
  }
}
