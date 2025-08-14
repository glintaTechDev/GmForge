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
      whereConditions.push('(Title LIKE ? OR Details LIKE ? OR Objectives LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Add category filters based on database schema
    if (!categories.includes('all')) {
      const categoryConditions: string[] = [];
      categories.forEach(category => {
        switch (category) {
          // Quest type filters
          case 'elite':
            categoryConditions.push('Type = 1');
            break;
          case 'life':
            categoryConditions.push('Type = 21');
            break;
          case 'pvp':
            categoryConditions.push('Type = 41');
            break;
          case 'raid':
            categoryConditions.push('Type = 62');
            break;
          case 'dungeon':
            categoryConditions.push('Type = 81');
            break;
          case 'world_event':
            categoryConditions.push('Type = 82');
            break;
          case 'legendary':
            categoryConditions.push('Type = 83');
            break;
          case 'escort':
            categoryConditions.push('Type = 84');
            break;
          case 'heroic':
            categoryConditions.push('Type = 85');
            break;
          // Level range filters
          case 'low_level':
            categoryConditions.push('QuestLevel BETWEEN 1 AND 20');
            break;
          case 'mid_level':
            categoryConditions.push('QuestLevel BETWEEN 21 AND 40');
            break;
          case 'high_level':
            categoryConditions.push('QuestLevel BETWEEN 41 AND 60');
            break;
          // Chain quest filter
          case 'chain_quests':
            categoryConditions.push('(NextQuestInChain > 0 OR PrevQuestId > 0)');
            break;
        }
      });
      
      if (categoryConditions.length > 0) {
        whereConditions.push(`(${categoryConditions.join(' OR ')})`);
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM quest_template ${whereClause}`;
    const countResult = await dbManager.query('mangos0', countQuery, params);
    const total = countResult[0]?.total || 0;
    const totalPages = Math.ceil(total / limit);

    // Get quests
    const questsQuery = `
      SELECT entry, Title as title, Details as details, Objectives as objectives, 
             QuestLevel as questlevel, MinLevel as minlevel, QuestFlags as questflags,
             NextQuestInChain as nextquestinchain, PrevQuestId as prevquestid,
             Type as type, RewOrReqMoney as rewardmoney
      FROM quest_template 
      ${whereClause}
      ORDER BY entry ASC
      LIMIT ? OFFSET ?
    `;
    const queryParams = [...params, limit, offset];
    const quests = await dbManager.query('mangos0', questsQuery, queryParams);

    return NextResponse.json({
      data: quests,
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
    console.error('Error fetching quests:', error);
    return NextResponse.json({ error: 'Failed to fetch quests' }, { status: 500 });
  }
}
