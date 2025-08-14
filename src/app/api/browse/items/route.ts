import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    // Ensure DB pools are initialized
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
      whereConditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    // Add category filters based on database schema
    if (!categories.includes('all')) {
      const categoryConditions: string[] = [];
      categories.forEach(category => {
        switch (category) {
          // Item class filters
          case 'armor':
            categoryConditions.push('class = 4');
            break;
          case 'weapons':
            categoryConditions.push('class = 2');
            break;
          case 'consumables':
            categoryConditions.push('class = 0');
            break;
          case 'trade_goods':
            categoryConditions.push('class = 7');
            break;
          case 'reagents':
            categoryConditions.push('class = 5');
            break;
          case 'projectiles':
            categoryConditions.push('class = 6');
            break;
          case 'quiver':
            categoryConditions.push('class = 11');
            break;
          case 'recipe':
            categoryConditions.push('class = 9');
            break;
          case 'gem':
            categoryConditions.push('class = 3');
            break;
          case 'miscellaneous':
            categoryConditions.push('class = 15');
            break;
          // Quality filters
          case 'poor':
            categoryConditions.push('Quality = 0');
            break;
          case 'common':
            categoryConditions.push('Quality = 1');
            break;
          case 'uncommon':
            categoryConditions.push('Quality = 2');
            break;
          case 'rare':
            categoryConditions.push('Quality = 3');
            break;
          case 'epic':
            categoryConditions.push('Quality = 4');
            break;
          case 'legendary':
            categoryConditions.push('Quality = 5');
            break;
          // Inventory type filters
          case 'head':
            categoryConditions.push('InventoryType = 1');
            break;
          case 'chest':
            categoryConditions.push('InventoryType = 5');
            break;
          case 'legs':
            categoryConditions.push('InventoryType = 7');
            break;
          case 'feet':
            categoryConditions.push('InventoryType = 8');
            break;
          case 'hands':
            categoryConditions.push('InventoryType = 10');
            break;
          case 'weapons_main':
            categoryConditions.push('InventoryType = 21');
            break;
          case 'weapons_two_hand':
            categoryConditions.push('InventoryType = 17');
            break;
          case 'shields':
            categoryConditions.push('InventoryType = 14');
            break;
          case 'ranged':
            categoryConditions.push('InventoryType = 15');
            break;
        }
      });
      
      if (categoryConditions.length > 0) {
        whereConditions.push(`(${categoryConditions.join(' OR ')})`);
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM item_template ${whereClause}`;
    const countResult = await dbManager.query('mangos0', countQuery, params);
    const total = countResult[0]?.total || 0;
    const totalPages = Math.ceil(total / limit);

    // Get items
    const itemsQuery = `
      SELECT entry, name, description, Quality as quality, ItemLevel as itemlevel, 
             class, subclass, InventoryType as inventorytype
      FROM item_template 
      ${whereClause}
      ORDER BY entry ASC
      LIMIT ? OFFSET ?
    `;
    const queryParams = [...params, limit, offset];
    const items = await dbManager.query('mangos0', itemsQuery, queryParams);

    return NextResponse.json({
      data: items,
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
    console.error('Error fetching items:', error);
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
  }
}
