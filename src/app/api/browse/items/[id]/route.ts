import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    dbManager.initializePools();
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const result = await dbManager.query('mangos0', 
      `SELECT 
        entry, name, description, quality, itemlevel, class, subclass,
        buyprice, sellprice, requiredlevel, inventorytype, displayid,
        bonding, material, stackable, maxcount, maxdurability, armor, block,
        stat_type1, stat_value1, stat_type2, stat_value2, stat_type3, stat_value3,
        stat_type4, stat_value4, stat_type5, stat_value5,
        dmg_min1, dmg_max1, dmg_type1, delay,
        spellid_1, spelltrigger_1, spellcharges_1, spellcooldown_1,
        spellcategory_1, spellcategorycooldown_1
      FROM item_template 
      WHERE entry = ?`,
      [id]
    );

    if (!result || result.length === 0) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error fetching item detail:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}