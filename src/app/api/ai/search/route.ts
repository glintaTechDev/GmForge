import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

type ContentType = 'items' | 'quests' | 'npcs' | 'all';

interface SearchSuggestion {
  type: ContentType;
  entry: number;
  name: string;
  description?: string;
  level?: number;
  quality?: number;
  relevanceScore: number;
}

export async function POST(request: NextRequest) {
  try {
    dbManager.initializePools();
    const body = await request.json();
    const { query, type = 'all', limit = 10 } = body;

    if (!query || query.trim().length < 2) {
      return NextResponse.json({ suggestions: [] });
    }

    const searchTerm = query.trim().toLowerCase();
    const suggestions: SearchSuggestion[] = [];

    // Enhanced keyword mapping for better suggestions
    const keywordMappings = {
      // Weapon types
      'sword': { type: 'items', filters: ['class = 2', 'subclass IN (0, 1, 7, 10, 15)'] },
      'big sword': { type: 'items', filters: ['class = 2', 'subclass = 1'] }, // Two-handed swords
      'large sword': { type: 'items', filters: ['class = 2', 'subclass = 1'] },
      'two handed sword': { type: 'items', filters: ['class = 2', 'subclass = 1'] },
      'axe': { type: 'items', filters: ['class = 2', 'subclass IN (0, 1, 6)'] },
      'big axe': { type: 'items', filters: ['class = 2', 'subclass = 1'] }, // Two-handed axes
      'mace': { type: 'items', filters: ['class = 2', 'subclass IN (4)'] },
      'bow': { type: 'items', filters: ['class = 2', 'subclass = 2'] },
      'staff': { type: 'items', filters: ['class = 2', 'subclass = 10'] },
      'dagger': { type: 'items', filters: ['class = 2', 'subclass = 15'] },
      'gun': { type: 'items', filters: ['class = 2', 'subclass = 3'] },
      
      // Armor types
      'armor': { type: 'items', filters: ['class = 4'] },
      'cloth': { type: 'items', filters: ['class = 4', 'subclass = 1'] },
      'leather': { type: 'items', filters: ['class = 4', 'subclass = 2'] },
      'mail': { type: 'items', filters: ['class = 4', 'subclass = 3'] },
      'plate': { type: 'items', filters: ['class = 4', 'subclass = 4'] },
      'shield': { type: 'items', filters: ['class = 4', 'subclass = 6'] },
      
      // Quality types
      'rare': { type: 'items', filters: ['Quality = 3'] },
      'epic': { type: 'items', filters: ['Quality = 4'] },
      'legendary': { type: 'items', filters: ['Quality = 5'] },
      'orange': { type: 'items', filters: ['Quality = 5'] },
      'common': { type: 'items', filters: ['Quality = 1'] },
      'uncommon': { type: 'items', filters: ['Quality = 2'] },
      'green': { type: 'items', filters: ['Quality = 2'] },
      'blue': { type: 'items', filters: ['Quality = 3'] },
      'purple': { type: 'items', filters: ['Quality = 4'] },
      
      // Quest types
      'kill': { type: 'quests', filters: ["Details LIKE '%kill%' OR Objectives LIKE '%kill%'"] },
      'collect': { type: 'quests', filters: ["Details LIKE '%collect%' OR Objectives LIKE '%collect%'"] },
      'escort': { type: 'quests', filters: ["Details LIKE '%escort%' OR Objectives LIKE '%escort%'"] },
      'chain': { type: 'quests', filters: ["NextQuestInChain > 0 OR PrevQuestId > 0"] },
      'quest chain': { type: 'quests', filters: ["NextQuestInChain > 0 OR PrevQuestId > 0"] },
      'quest line': { type: 'quests', filters: ["NextQuestInChain > 0 OR PrevQuestId > 0"] },
      'series': { type: 'quests', filters: ["NextQuestInChain > 0 OR PrevQuestId > 0"] },
      'dungeon': { type: 'quests', filters: ["Details LIKE '%dungeon%' OR Details LIKE '%instance%'"] },
      'raid': { type: 'quests', filters: ["Details LIKE '%raid%'"] },
      
      // NPC types
      'vendor': { type: 'npcs', filters: ['NpcFlags & 128'] },
      'trainer': { type: 'npcs', filters: ['NpcFlags & 4'] },
      'questgiver': { type: 'npcs', filters: ['NpcFlags & 2'] },
      'innkeeper': { type: 'npcs', filters: ['NpcFlags & 65536'] },
      'banker': { type: 'npcs', filters: ['NpcFlags & 131072'] },
      'flightmaster': { type: 'npcs', filters: ['NpcFlags & 8192'] },
      
      // Level ranges
      'lowlevel': { type: 'all', filters: [] },
      'highlevel': { type: 'all', filters: [] },
      'endgame': { type: 'all', filters: [] },
    };

    // Check for keyword matches
    const keywordMatch = keywordMappings[searchTerm as keyof typeof keywordMappings];
    
    // Get content type priorities
    const searchTypes = type === 'all' ? ['items', 'quests', 'npcs'] : [type];

    for (const searchType of searchTypes) {
      let baseQuery = '';
      let searchFilters = '';
      let orderBy = '';

      if (searchType === 'items') {
        baseQuery = `
          SELECT entry, name, description, Quality as quality, ItemLevel as level,
                 'items' as type, class, subclass
          FROM item_template
        `;
        
        if (keywordMatch && keywordMatch.type === 'items') {
          searchFilters = keywordMatch.filters.join(' AND ');
        } else {
          searchFilters = `(name LIKE ? OR description LIKE ?)`;
        }
        
        orderBy = `ORDER BY 
          CASE 
            WHEN name LIKE ? THEN 1
            WHEN name LIKE ? THEN 2
            WHEN description LIKE ? THEN 3
            ELSE 4
          END,
          Quality DESC, ItemLevel DESC, entry ASC`;
      } else if (searchType === 'quests') {
        baseQuery = `
          SELECT entry, Title as name, Details as description, QuestLevel as level,
                 'quests' as type, Type as quest_type
          FROM quest_template
        `;
        
        if (keywordMatch && keywordMatch.type === 'quests') {
          searchFilters = keywordMatch.filters.join(' AND ');
        } else {
          searchFilters = `(Title LIKE ? OR Details LIKE ? OR Objectives LIKE ?)`;
        }
        
        orderBy = `ORDER BY 
          CASE 
            WHEN Title LIKE ? THEN 1
            WHEN Title LIKE ? THEN 2
            WHEN Details LIKE ? THEN 3
            ELSE 4
          END,
          QuestLevel DESC, entry ASC`;
      } else if (searchType === 'npcs') {
        baseQuery = `
          SELECT Entry as entry, Name as name, SubName as description, 
                 MaxLevel as level, 'npcs' as type, CreatureType as creature_type
          FROM creature_template
        `;
        
        if (keywordMatch && keywordMatch.type === 'npcs') {
          searchFilters = keywordMatch.filters.join(' AND ');
        } else {
          searchFilters = `(Name LIKE ? OR SubName LIKE ?)`;
        }
        
        orderBy = `ORDER BY 
          CASE 
            WHEN Name LIKE ? THEN 1
            WHEN Name LIKE ? THEN 2
            WHEN SubName LIKE ? THEN 3
            ELSE 4
          END,
          MaxLevel DESC, Entry ASC`;
      }

      const query_sql = `${baseQuery} WHERE ${searchFilters} ${orderBy} LIMIT ?`;
      
      let params: any[] = [];
      if (keywordMatch && (keywordMatch.type === searchType || keywordMatch.type === 'all')) {
        // For keyword matches, only add the limit parameter
        params = [];
      } else {
        // For text search
        if (searchType === 'items') {
          params = [
            `%${searchTerm}%`, `%${searchTerm}%`, // WHERE clause
            `${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%` // ORDER BY clause
          ];
        } else if (searchType === 'quests') {
          params = [
            `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, // WHERE clause
            `${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%` // ORDER BY clause
          ];
        } else if (searchType === 'npcs') {
          params = [
            `%${searchTerm}%`, `%${searchTerm}%`, // WHERE clause
            `${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%` // ORDER BY clause
          ];
        }
      }

      // Special handling for keyword matches - construct simpler query
      if (keywordMatch && (keywordMatch.type === searchType || keywordMatch.type === 'all')) {
        if (searchType === 'items') {
          baseQuery = `
            SELECT entry, name, description, Quality as quality, ItemLevel as level,
                   'items' as type, class, subclass
            FROM item_template
          `;
          orderBy = `ORDER BY Quality DESC, ItemLevel DESC, entry ASC`;
        } else if (searchType === 'quests') {
          baseQuery = `
            SELECT entry, Title as name, Details as description, QuestLevel as level,
                   'quests' as type, Type as quest_type
            FROM quest_template
          `;
          orderBy = `ORDER BY QuestLevel DESC, entry ASC`;
        } else if (searchType === 'npcs') {
          baseQuery = `
            SELECT Entry as entry, Name as name, SubName as description, 
                   MaxLevel as level, 'npcs' as type, CreatureType as creature_type
            FROM creature_template
          `;
          orderBy = `ORDER BY MaxLevel DESC, Entry ASC`;
        }
      }
      
      params.push(Math.ceil(limit / searchTypes.length));

      const results = await dbManager.query('mangos0', query_sql, params);

      // Convert results to suggestions with relevance scoring
      for (const row of results) {
        let relevanceScore = 0;
        const name = row.name.toLowerCase();
        const desc = (row.description || '').toLowerCase();

        // Calculate relevance score
        if (name === searchTerm) relevanceScore += 100;
        else if (name.startsWith(searchTerm)) relevanceScore += 80;
        else if (name.includes(searchTerm)) relevanceScore += 60;
        else if (desc.includes(searchTerm)) relevanceScore += 40;

        // Bonus for quality/level
        if (row.quality && row.quality >= 4) relevanceScore += 10;
        if (row.level && row.level >= 60) relevanceScore += 5;

        suggestions.push({
          type: row.type,
          entry: row.entry,
          name: row.name,
          description: row.description,
          level: row.level,
          quality: row.quality,
          relevanceScore
        });
      }
    }

    // Sort by relevance score and limit results
    suggestions.sort((a, b) => b.relevanceScore - a.relevanceScore);
    const topSuggestions = suggestions.slice(0, limit);

    return NextResponse.json({ 
      suggestions: topSuggestions,
      query: searchTerm,
      totalFound: suggestions.length
    });

  } catch (error) {
    console.error('AI search error:', error);
    return NextResponse.json({ 
      suggestions: [],
      error: 'Search failed' 
    }, { status: 500 });
  }
}
