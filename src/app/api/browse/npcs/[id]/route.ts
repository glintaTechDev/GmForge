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
      return NextResponse.json({ error: 'Invalid NPC ID' }, { status: 400 });
    }

    const result = await dbManager.query('mangos0',
      `SELECT 
        Entry as entry, Name as name, SubName as subname, GossipMenuId as gossip_menu_id, 
        MinLevel as minlevel, MaxLevel as maxlevel, MinLevelHealth as minhealth, 
        MaxLevelHealth as maxhealth, MinLevelMana as minmana, MaxLevelMana as maxmana, 
        Armor as armor, FactionAlliance as faction, NpcFlags as npcflag,
        SpeedWalk as speed_walk, SpeedRun as speed_run, Scale as scale, Rank as rank, 
        DamageSchool as dmgschool, MeleeBaseAttackTime as BaseAttackTime,
        RangedBaseAttackTime as RangeAttackTime, DamageVariance as BaseVariance, 
        DamageVariance as RangeVariance, UnitClass as unit_class,
        UnitFlags as unit_flags, DynamicFlags as unit_flags2, DynamicFlags as dynamicflags, 
        Family as family, TrainerType as trainer_type, TrainerSpell as trainer_spell, 
        TrainerClass as trainer_class, TrainerRace as trainer_race, CreatureType as type, 
        CreatureTypeFlags as type_flags, LootId as lootid, PickpocketLootId as pickpocketloot, 
        SkinningLootId as skinloot, PetSpellDataId as PetSpellDataId, 0 as VehicleId,
        MinLootGold as mingold, MaxLootGold as maxgold, AIName as AIName, 
        MovementType as MovementType, InhabitType as InhabitType, 0 as HoverHeight,
        HealthMultiplier as HealthModifier, PowerMultiplier as ManaModifier, 
        ArmorMultiplier as ArmorModifier, DamageMultiplier as DamageModifier,
        ExperienceMultiplier as ExperienceModifier, RacialLeader as RacialLeader, 
        MechanicImmuneMask as mechanic_immune_mask, ExtraFlags as flags_extra
      FROM creature_template 
      WHERE Entry = ?`,
      [id]
    );

    if (!result || result.length === 0) {
      return NextResponse.json({ error: 'NPC not found' }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error fetching NPC detail:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
