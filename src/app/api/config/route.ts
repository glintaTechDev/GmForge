import { NextRequest, NextResponse } from 'next/server';
import { getConfig, updateConfig, validateExecutable } from '@/lib/config';

export async function GET() {
  try {
    const config = getConfig();
    return NextResponse.json(config);
  } catch (error) {
    console.error('Error getting config:', error);
    return NextResponse.json({ error: 'Failed to get configuration' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mangosdPath, realmdPath } = body;

    // Validate paths if provided
    if (mangosdPath && !validateExecutable(mangosdPath)) {
      return NextResponse.json({ error: 'Invalid mangosd.exe path' }, { status: 400 });
    }
    if (realmdPath && !validateExecutable(realmdPath)) {
      return NextResponse.json({ error: 'Invalid realmd.exe path' }, { status: 400 });
    }

    const updatedConfig = updateConfig({ mangosdPath, realmdPath });
    return NextResponse.json(updatedConfig);
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json({ error: 'Failed to update configuration' }, { status: 500 });
  }
}
