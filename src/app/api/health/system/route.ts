import { NextResponse } from 'next/server';
import { systemMonitor } from '@/lib/system';

export async function GET() {
  try {
    const systemStats = await systemMonitor.getSystemStats();

    return NextResponse.json(systemStats);
  } catch (error) {
    console.error('System metrics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch system metrics' },
      { status: 500 }
    );
  }
}
