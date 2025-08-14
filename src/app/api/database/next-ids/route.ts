import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    // Initialize database pools
    dbManager.initializePools();
    
    console.log('Fetching next available entry IDs...');
    
    // Get the highest entry IDs from each table
    const [itemResult] = await dbManager.query('mangos0', 
      'SELECT MAX(entry) as max_entry FROM item_template'
    );
    
    const [questResult] = await dbManager.query('mangos0', 
      'SELECT MAX(entry) as max_entry FROM quest_template'
    );
    
    const [npcResult] = await dbManager.query('mangos0', 
      'SELECT MAX(Entry) as max_entry FROM creature_template'
    );

    // Calculate next available IDs
    // Use a safe starting point of 100000 if no custom entries exist
    const nextItemId = Math.max((itemResult[0]?.max_entry || 0) + 1, 100000);
    const nextQuestId = Math.max((questResult[0]?.max_entry || 0) + 1, 100000);
    const nextNpcId = Math.max((npcResult[0]?.max_entry || 0) + 1, 100000);

    console.log('Next available IDs:', {
      item: nextItemId,
      quest: nextQuestId,
      npc: nextNpcId
    });

    return NextResponse.json({
      success: true,
      nextIds: {
        item: nextItemId,
        quest: nextQuestId,
        npc: nextNpcId
      }
    });

  } catch (error) {
    console.error('Error fetching next IDs:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch next available IDs',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
