import { NextResponse } from 'next/server';
import { ollamaClient } from '@/lib/ollama';

export async function GET() {
  try {
    const isConnected = await ollamaClient.testConnection();
    const models = isConnected ? await ollamaClient.getAvailableModels() : [];

    return NextResponse.json({
      status: isConnected ? 'connected' : 'disconnected',
      connected: isConnected,
      models,
      host: process.env.OLLAMA_HOST || 'http://localhost:11434',
    });
  } catch (error: any) {
    console.error('Ollama status check error:', error);
    return NextResponse.json({
      status: 'disconnected',
      connected: false,
      models: [],
      error: error?.message || 'Failed to connect to Ollama',
    });
  }
}
