import { NextRequest, NextResponse } from 'next/server';
import { raClient } from '@/lib/ra';

export async function POST(request: NextRequest) {
  try {
    const { command } = await request.json();
    if (!command || typeof command !== 'string') {
      return NextResponse.json({ error: 'command is required' }, { status: 400 });
    }
    const output = await raClient.exec(command);
    return NextResponse.json({ output });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'RA error' }, { status: 500 });
  }
}


