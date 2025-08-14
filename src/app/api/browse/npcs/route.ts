import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    dbManager.initializePools();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search') || '';
    const categories = searchParams.get('categories')?.split(',') || ['all'];
    const offset = (page - 1) * limit;

    let whereConditions: string[] = [];
    const params: any[] = [];

    if (search) {
      whereConditions.push('(Name LIKE ? OR SubName LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    // Add category filters based on database schema
    if (!categories.includes('all')) {
      const categoryConditions: string[] = [];
      categories.forEach(category => {
        switch (category) {
          // Creature type filters
          case 'beast':
            categoryConditions.push('CreatureType = 1');
          break;
          case 'dragonkin':
            categoryConditions.push('CreatureType = 2');
          break;
          case 'demon':
            categoryConditions.push('CreatureType = 3');
          break;
          case 'elemental':
            categoryConditions.push('CreatureType = 4');
          break;
          case 'giant':
            categoryConditions.push('CreatureType = 5');
          break;
          case 'undead':
            categoryConditions.push('CreatureType = 6');
          break;
          case 'humanoid':
            categoryConditions.push('CreatureType = 7');
          break;
          case 'critter':
            categoryConditions.push('CreatureType = 8');
          break;
          case 'mechanical':
            categoryConditions.push('CreatureType = 9');
          break;
          case 'not_specified':
            categoryConditions.push('CreatureType = 10');
          break;
        case 'totem':
            categoryConditions.push('CreatureType = 11');
          break;
        case 'non_combat_pet':
            categoryConditions.push('CreatureType = 12');
          break;
        case 'gas_cloud':
            categoryConditions.push('CreatureType = 13');
          break;
        // NPC flag filters (using bitwise AND)
        case 'gossip':
            categoryConditions.push('(NpcFlags & 1) > 0');
          break;
        case 'questgiver':
            categoryConditions.push('(NpcFlags & 2) > 0');
          break;
        case 'vendor':
            categoryConditions.push('(NpcFlags & 4) > 0');
          break;
        case 'flight_master':
            categoryConditions.push('(NpcFlags & 8) > 0');
          break;
        case 'trainer':
            categoryConditions.push('(NpcFlags & 16) > 0');
          break;
        case 'spirit_healer':
            categoryConditions.push('(NpcFlags & 32) > 0');
          break;
        case 'spirit_guide':
            categoryConditions.push('(NpcFlags & 64) > 0');
          break;
        case 'innkeeper':
            categoryConditions.push('(NpcFlags & 128) > 0');
          break;
        case 'banker':
            categoryConditions.push('(NpcFlags & 256) > 0');
          break;
        case 'auctioneer':
            categoryConditions.push('(NpcFlags & 2097152) > 0');
          break;
        // Rank filters
        case 'normal':
            categoryConditions.push('Rank = 0');
          break;
        case 'elite':
            categoryConditions.push('Rank = 1');
          break;
        case 'rare_elite':
            categoryConditions.push('Rank = 2');
          break;
        case 'boss':
            categoryConditions.push('Rank = 3');
          break;
        }
      });
      
      if (categoryConditions.length > 0) {
        whereConditions.push(`(${categoryConditions.join(' OR ')})`);
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM creature_template ${whereClause}`;
    const countResult = await dbManager.query('mangos0', countQuery, params);
    const total = countResult[0]?.total || 0;
    const totalPages = Math.ceil(total / limit);

    // Get NPCs
    const npcsQuery = `
      SELECT Entry as entry, Name as name, SubName as subname, 
             MinLevel as minlevel, MaxLevel as maxlevel, 
             NpcFlags as npcflag, FactionAlliance as faction,
             CreatureType as creaturetype, Rank as rank
      FROM creature_template 
      ${whereClause}
      ORDER BY entry ASC
      LIMIT ? OFFSET ?
    `;
    const queryParams = [...params, limit, offset];
    const npcs = await dbManager.query('mangos0', npcsQuery, queryParams);

    return NextResponse.json({
      data: npcs,
      totalPages,
      totalCount: total,
      pagination: {
        page,
        totalPages,
        total,
        limit
      }
    });
  } catch (error) {
    console.error('Error fetching NPCs:', error);
    return NextResponse.json({ error: 'Failed to fetch NPCs' }, { status: 500 });
  }
}
