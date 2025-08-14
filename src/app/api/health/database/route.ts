import { NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET() {
  try {
    // Initialize database pools if not already done
    dbManager.initializePools();

    const databases = ['realmd', 'mangos0', 'character0'];
    const stats: any[] = [];

    for (const dbName of databases) {
      try {
        const isConnected = await dbManager.testConnection(dbName);
        const poolStats = await dbManager.getPoolStats(dbName);
        
        stats.push({
          name: dbName,
          status: isConnected ? 'connected' : 'disconnected',
          totalConnections: poolStats.totalConnections,
          activeConnections: poolStats.activeConnections,
          idleConnections: poolStats.idleConnections,
          queuedRequests: poolStats.queuedRequests,
          avgResponseTime: 0,
        });
      } catch (error) {
        stats.push({
          name: dbName,
          status: 'error',
          totalConnections: 0,
          activeConnections: 0,
          idleConnections: 0,
          queuedRequests: 0,
          avgResponseTime: 0,
        });
      }
    }

    // Aggregate quick counts for dashboard
    try {
      const counts = await Promise.all([
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM item_template'),
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM quest_template'),
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM creature_template'),
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM creature'),
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM gossip_menu'),
        dbManager.executeQuery<{ c: number }>('mangos0', 'SELECT COUNT(*) c FROM npc_text'),
        dbManager.executeQuery<{ c: number }>('character0', 'SELECT COUNT(*) c FROM characters'),
        dbManager.executeQuery<{ c: number }>('realmd', 'SELECT COUNT(*) c FROM account'),
      ]);

      const dashboard = {
        items: counts[0][0]?.c ?? 0,
        quests: counts[1][0]?.c ?? 0,
        creatureTemplates: counts[2][0]?.c ?? 0,
        creatureSpawns: counts[3][0]?.c ?? 0,
        gossipMenus: counts[4][0]?.c ?? 0,
        npcTexts: counts[5][0]?.c ?? 0,
        characters: counts[6][0]?.c ?? 0,
        accounts: counts[7][0]?.c ?? 0,
      };

      return NextResponse.json({ pools: stats, dashboard });
    } catch {
      return NextResponse.json({ pools: stats });
    }
  } catch (error) {
    console.error('Database health check error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch database statistics' },
      { status: 500 }
    );
  }
}
