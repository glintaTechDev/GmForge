import { GameItem, Quest, NPC } from './ollama';

export class SQLGenerator {
  private static instance: SQLGenerator;

  private constructor() {}

  public static getInstance(): SQLGenerator {
    if (!SQLGenerator.instance) {
      SQLGenerator.instance = new SQLGenerator();
    }
    return SQLGenerator.instance;
  }

  public generateItemSQL(item: GameItem): string {
    // Comprehensive item_template fields based on MaNGOS database schema
    const fields = [
      'entry', 'class', 'subclass', 'name', 'displayid', 'Quality', 'Flags',
      'BuyCount', 'BuyPrice', 'SellPrice', 'InventoryType', 'AllowableClass', 'AllowableRace',
      'ItemLevel', 'RequiredLevel', 'RequiredSkill', 'RequiredSkillRank', 'requiredspell',
      'requiredhonorrank', 'RequiredCityRank', 'RequiredReputationFaction', 'RequiredReputationRank',
      'maxcount', 'stackable', 'ContainerSlots',
      'stat_type1', 'stat_value1', 'stat_type2', 'stat_value2', 'stat_type3', 'stat_value3',
      'stat_type4', 'stat_value4', 'stat_type5', 'stat_value5', 'stat_type6', 'stat_value6',
      'stat_type7', 'stat_value7', 'stat_type8', 'stat_value8', 'stat_type9', 'stat_value9',
      'stat_type10', 'stat_value10',
      'dmg_min1', 'dmg_max1', 'dmg_type1', 'dmg_min2', 'dmg_max2', 'dmg_type2',
      'dmg_min3', 'dmg_max3', 'dmg_type3', 'dmg_min4', 'dmg_max4', 'dmg_type4',
      'dmg_min5', 'dmg_max5', 'dmg_type5',
      'armor', 'holy_res', 'fire_res', 'nature_res', 'frost_res', 'shadow_res', 'arcane_res',
      'delay', 'ammo_type', 'RangedModRange', 'block',
      'spellid_1', 'spelltrigger_1', 'spellcharges_1', 'spellcooldown_1', 'spellcategory_1',
      'spellid_2', 'spelltrigger_2', 'spellcharges_2', 'spellcooldown_2', 'spellcategory_2',
      'spellid_3', 'spelltrigger_3', 'spellcharges_3', 'spellcooldown_3', 'spellcategory_3',
      'spellid_4', 'spelltrigger_4', 'spellcharges_4', 'spellcooldown_4', 'spellcategory_4',
      'spellid_5', 'spelltrigger_5', 'spellcharges_5', 'spellcooldown_5', 'spellcategory_5',
      'bonding', 'description', 'PageText', 'LanguageID', 'PageMaterial', 'startquest',
      'lockid', 'Material', 'sheath', 'RandomProperty', 'itemset', 'MaxDurability',
      'area', 'Map', 'BagFamily', 'DisenchantID', 'FoodType', 'minMoneyLoot', 'maxMoneyLoot',
      'Duration', 'ExtraFlags'
    ];

    const values = [
      item.entry, (item as any).class || item.class, (item as any).subclass || item.subclass,
      `'${this.escapeString(item.name)}'`, (item as any).displayid || this.getDisplayIdForClass(item.class, item.subclass),
      (item as any).quality || item.quality, (item as any).flags || 0,
      1, (item as any).buyprice || item.buyprice, (item as any).sellprice || item.sellprice,
      (item as any).inventorytype || this.getInventoryTypeForClass(item.class, item.subclass),
      (item as any).allowableclass || -1, (item as any).allowablerace || -1,
      (item as any).itemlevel || item.itemlevel, (item as any).requiredlevel || item.requiredlevel,
      (item as any).requiredskill || 0, (item as any).requiredskillrank || 0, (item as any).requiredspell || 0,
      (item as any).requiredhonorrank || 0, (item as any).requiredcityrank || 0,
      (item as any).requiredreputationfaction || 0, (item as any).requiredreputationrank || 0,
      (item as any).maxcount || item.maxcount, (item as any).stackable || item.stackable, (item as any).containerslots || 0,
      (item as any).stat_type1 || 0, (item as any).stat_value1 || 0, (item as any).stat_type2 || 0, (item as any).stat_value2 || 0,
      (item as any).stat_type3 || 0, (item as any).stat_value3 || 0, (item as any).stat_type4 || 0, (item as any).stat_value4 || 0,
      (item as any).stat_type5 || 0, (item as any).stat_value5 || 0, (item as any).stat_type6 || 0, (item as any).stat_value6 || 0,
      (item as any).stat_type7 || 0, (item as any).stat_value7 || 0, (item as any).stat_type8 || 0, (item as any).stat_value8 || 0,
      (item as any).stat_type9 || 0, (item as any).stat_value9 || 0, (item as any).stat_type10 || 0, (item as any).stat_value10 || 0,
      (item as any).dmg_min1 || 0, (item as any).dmg_max1 || 0, (item as any).dmg_type1 || 0,
      (item as any).dmg_min2 || 0, (item as any).dmg_max2 || 0, (item as any).dmg_type2 || 0,
      (item as any).dmg_min3 || 0, (item as any).dmg_max3 || 0, (item as any).dmg_type3 || 0,
      (item as any).dmg_min4 || 0, (item as any).dmg_max4 || 0, (item as any).dmg_type4 || 0,
      (item as any).dmg_min5 || 0, (item as any).dmg_max5 || 0, (item as any).dmg_type5 || 0,
      (item as any).armor || 0, (item as any).holy_res || 0, (item as any).fire_res || 0, (item as any).nature_res || 0,
      (item as any).frost_res || 0, (item as any).shadow_res || 0, (item as any).arcane_res || 0,
      (item as any).delay || 0, (item as any).ammo_type || 0, (item as any).rangedmodrange || 0, (item as any).block || 0,
      (item as any).spellid_1 || 0, (item as any).spelltrigger_1 || 0, (item as any).spellcharges_1 || 0, (item as any).spellcooldown_1 || -1, (item as any).spellcategory_1 || 0,
      (item as any).spellid_2 || 0, (item as any).spelltrigger_2 || 0, (item as any).spellcharges_2 || 0, (item as any).spellcooldown_2 || -1, (item as any).spellcategory_2 || 0,
      (item as any).spellid_3 || 0, (item as any).spelltrigger_3 || 0, (item as any).spellcharges_3 || 0, (item as any).spellcooldown_3 || -1, (item as any).spellcategory_3 || 0,
      (item as any).spellid_4 || 0, (item as any).spelltrigger_4 || 0, (item as any).spellcharges_4 || 0, (item as any).spellcooldown_4 || -1, (item as any).spellcategory_4 || 0,
      (item as any).spellid_5 || 0, (item as any).spelltrigger_5 || 0, (item as any).spellcharges_5 || 0, (item as any).spellcooldown_5 || -1, (item as any).spellcategory_5 || 0,
      (item as any).bonding || item.bonding, `'${this.escapeString((item as any).description || item.description || '')}'`,
      0, 0, 0, (item as any).startquest || 0, 0, (item as any).material || 0, (item as any).sheath || 0, (item as any).randomProperty || 0,
      0, (item as any).maxdurability || 0, (item as any).area || 0, (item as any).map || 0, (item as any).bagfamily || 0,
      0, 0, 0, 0, (item as any).duration || 0, (item as any).extraflags || 0
    ];

    return `-- Generated Item: ${item.name}\nINSERT INTO item_template (${fields.join(', ')}) VALUES (${values.join(', ')});`;
  }

  public generateQuestSQL(quest: Quest): string {
    // Comprehensive quest_template fields based on MaNGOS database schema
    const fields = [
      'entry', 'Method', 'ZoneOrSort', 'MinLevel', 'QuestLevel', 'Type', 'RequiredClasses', 'RequiredRaces',
      'RequiredSkill', 'RequiredSkillValue', 'RepObjectiveFaction', 'RepObjectiveValue',
      'RequiredMinRepFaction', 'RequiredMinRepValue', 'RequiredMaxRepFaction', 'RequiredMaxRepValue',
      'SuggestedPlayers', 'LimitTime', 'QuestFlags', 'SpecialFlags', 'PrevQuestId', 'NextQuestId',
      'ExclusiveGroup', 'NextQuestInChain', 'SrcItemId', 'SrcItemCount', 'SrcSpell',
      'Title', 'Details', 'Objectives', 'OfferRewardText', 'RequestItemsText', 'EndText',
      'ObjectiveText1', 'ObjectiveText2', 'ObjectiveText3', 'ObjectiveText4',
      'ReqItemId1', 'ReqItemId2', 'ReqItemId3', 'ReqItemId4',
      'ReqItemCount1', 'ReqItemCount2', 'ReqItemCount3', 'ReqItemCount4',
      'ReqSourceId1', 'ReqSourceId2', 'ReqSourceId3', 'ReqSourceId4',
      'ReqSourceCount1', 'ReqSourceCount2', 'ReqSourceCount3', 'ReqSourceCount4',
      'ReqCreatureOrGOId1', 'ReqCreatureOrGOId2', 'ReqCreatureOrGOId3', 'ReqCreatureOrGOId4',
      'ReqCreatureOrGOCount1', 'ReqCreatureOrGOCount2', 'ReqCreatureOrGOCount3', 'ReqCreatureOrGOCount4',
      'ReqSpellCast1', 'ReqSpellCast2', 'ReqSpellCast3', 'ReqSpellCast4',
      'RewChoiceItemId1', 'RewChoiceItemId2', 'RewChoiceItemId3', 'RewChoiceItemId4', 'RewChoiceItemId5', 'RewChoiceItemId6',
      'RewChoiceItemCount1', 'RewChoiceItemCount2', 'RewChoiceItemCount3', 'RewChoiceItemCount4', 'RewChoiceItemCount5', 'RewChoiceItemCount6',
      'RewItemId1', 'RewItemId2', 'RewItemId3', 'RewItemId4',
      'RewItemCount1', 'RewItemCount2', 'RewItemCount3', 'RewItemCount4',
      'RewRepFaction1', 'RewRepFaction2', 'RewRepFaction3', 'RewRepFaction4', 'RewRepFaction5',
      'RewRepValue1', 'RewRepValue2', 'RewRepValue3', 'RewRepValue4', 'RewRepValue5',
      'RewOrReqMoney', 'RewMoneyMaxLevel', 'RewSpell', 'RewSpellCast', 'RewMailTemplateId', 'RewMailDelaySecs',
      'PointMapId', 'PointX', 'PointY', 'PointOpt',
      'DetailsEmote1', 'DetailsEmote2', 'DetailsEmote3', 'DetailsEmote4',
      'DetailsEmoteDelay1', 'DetailsEmoteDelay2', 'DetailsEmoteDelay3', 'DetailsEmoteDelay4',
      'IncompleteEmote', 'CompleteEmote',
      'OfferRewardEmote1', 'OfferRewardEmote2', 'OfferRewardEmote3', 'OfferRewardEmote4',
      'OfferRewardEmoteDelay1', 'OfferRewardEmoteDelay2', 'OfferRewardEmoteDelay3', 'OfferRewardEmoteDelay4',
      'StartScript', 'CompleteScript'
    ];

    const values = [
      quest.entry, (quest as any).method || quest.method, (quest as any).zoneorsorting || quest.zoneorsorting,
      (quest as any).minlevel || 1, (quest as any).questlevel || quest.questlevel,
      (quest as any).type || quest.type, (quest as any).requiredclasses || 0, (quest as any).requiredraces || 0,
      (quest as any).requiredskill || 0, (quest as any).requiredskillvalue || 0,
      (quest as any).repobjectivefaction || 0, (quest as any).repobjectivevalue || 0,
      (quest as any).requiredminfaction || 0, (quest as any).requiredminrepvalue || 0,
      (quest as any).requiredmaxfaction || 0, (quest as any).requiredmaxrepvalue || 0,
      (quest as any).suggestedplayers || 1, (quest as any).limittime || 0,
      (quest as any).questflags || 8, (quest as any).specialflags || 0,
      (quest as any).prevquestid || 0, (quest as any).nextquestid || 0, (quest as any).exclusivegroup || 0,
      (quest as any).nextquestinchain || 0, (quest as any).srcitemid || 0, (quest as any).srcitemcount || 0, (quest as any).srcspell || 0,
      `'${this.escapeString(quest.title)}'`, `'${this.escapeString(quest.details)}'`,
      `'${this.escapeString(quest.objectives)}'`, `'${this.escapeString(quest.offerrewardtext)}'`,
      `'${this.escapeString(quest.requestitemstext)}'`, `'${this.escapeString(quest.endtext)}'`,
      `'${this.escapeString((quest as any).objectivetext1 || '')}'`, `'${this.escapeString((quest as any).objectivetext2 || '')}'`,
      `'${this.escapeString((quest as any).objectivetext3 || '')}'`, `'${this.escapeString((quest as any).objectivetext4 || '')}'`,
      (quest as any).reqitemid1 || 0, (quest as any).reqitemid2 || 0, (quest as any).reqitemid3 || 0, (quest as any).reqitemid4 || 0,
      (quest as any).reqitemcount1 || 0, (quest as any).reqitemcount2 || 0, (quest as any).reqitemcount3 || 0, (quest as any).reqitemcount4 || 0,
      (quest as any).reqsourceid1 || 0, (quest as any).reqsourceid2 || 0, (quest as any).reqsourceid3 || 0, (quest as any).reqsourceid4 || 0,
      (quest as any).reqsourcecount1 || 0, (quest as any).reqsourcecount2 || 0, (quest as any).reqsourcecount3 || 0, (quest as any).reqsourcecount4 || 0,
      (quest as any).reqcreatureorgoid1 || 0, (quest as any).reqcreatureorgoid2 || 0, (quest as any).reqcreatureorgoid3 || 0, (quest as any).reqcreatureorgoid4 || 0,
      (quest as any).reqcreatureorgocount1 || 0, (quest as any).reqcreatureorgocount2 || 0, (quest as any).reqcreatureorgocount3 || 0, (quest as any).reqcreatureorgocount4 || 0,
      (quest as any).reqspellcast1 || 0, (quest as any).reqspellcast2 || 0, (quest as any).reqspellcast3 || 0, (quest as any).reqspellcast4 || 0,
      (quest as any).rewchoiceitemid1 || 0, (quest as any).rewchoiceitemid2 || 0, (quest as any).rewchoiceitemid3 || 0,
      (quest as any).rewchoiceitemid4 || 0, (quest as any).rewchoiceitemid5 || 0, (quest as any).rewchoiceitemid6 || 0,
      (quest as any).rewchoiceitemcount1 || 0, (quest as any).rewchoiceitemcount2 || 0, (quest as any).rewchoiceitemcount3 || 0,
      (quest as any).rewchoiceitemcount4 || 0, (quest as any).rewchoiceitemcount5 || 0, (quest as any).rewchoiceitemcount6 || 0,
      (quest as any).rewitemid1 || 0, (quest as any).rewitemid2 || 0, (quest as any).rewitemid3 || 0, (quest as any).rewitemid4 || 0,
      (quest as any).rewitemcount1 || 0, (quest as any).rewitemcount2 || 0, (quest as any).rewitemcount3 || 0, (quest as any).rewitemcount4 || 0,
      (quest as any).rewrepfaction1 || 0, (quest as any).rewrepfaction2 || 0, (quest as any).rewrepfaction3 || 0, (quest as any).rewrepfaction4 || 0, (quest as any).rewrepfaction5 || 0,
      (quest as any).rewrepvalue1 || 0, (quest as any).rewrepvalue2 || 0, (quest as any).rewrepvalue3 || 0, (quest as any).rewrepvalue4 || 0, (quest as any).rewrepvalue5 || 0,
      (quest as any).rewordrqmoney || quest.rewardmoney || 0, (quest as any).rewmoneyatlevel || 0,
      (quest as any).rewspell || 0, (quest as any).rewspellcast || 0, (quest as any).rewmailtemplateid || 0, (quest as any).rewmaildelaysecs || 0,
      (quest as any).pointmapid || 0, (quest as any).pointx || 0, (quest as any).pointy || 0, (quest as any).pointopt || 0,
      (quest as any).detailsemote1 || 0, (quest as any).detailsemote2 || 0, (quest as any).detailsemote3 || 0, (quest as any).detailsemote4 || 0,
      (quest as any).detailsemotedelay1 || 0, (quest as any).detailsemotedelay2 || 0, (quest as any).detailsemotedelay3 || 0, (quest as any).detailsemotedelay4 || 0,
      (quest as any).incompleteemote || 0, (quest as any).completeemote || 0,
      (quest as any).offerrewardemote1 || 0, (quest as any).offerrewardemote2 || 0, (quest as any).offerrewardemote3 || 0, (quest as any).offerrewardemote4 || 0,
      (quest as any).offerrewardemotedelay1 || 0, (quest as any).offerrewardemotedelay2 || 0, (quest as any).offerrewardemotedelay3 || 0, (quest as any).offerrewardemotedelay4 || 0,
      (quest as any).startscript || 0, (quest as any).completescript || 0
    ];

    return `-- Generated Quest: ${quest.title}\nINSERT INTO quest_template (${fields.join(', ')}) VALUES (${values.join(', ')});`;
  }

  public generateNPCSQL(npc: NPC): string {
    // Comprehensive creature_template fields based on MaNGOS database schema
    const fields = [
      'Entry', 'Name', 'SubName', 'MinLevel', 'MaxLevel', 
      'ModelId1', 'ModelId2', 'ModelId3', 'ModelId4',
      'FactionAlliance', 'FactionHorde', 'Scale', 'Family', 'CreatureType', 'InhabitType',
      'RegenerateStats', 'RacialLeader', 'NpcFlags', 'UnitFlags', 'DynamicFlags', 'ExtraFlags', 'CreatureTypeFlags',
      'SpeedWalk', 'SpeedRun', 'UnitClass', 'Rank',
      'HealthMultiplier', 'PowerMultiplier', 'DamageMultiplier', 'DamageVariance', 'ArmorMultiplier', 'ExperienceMultiplier',
      'MinLevelHealth', 'MaxLevelHealth', 'MinLevelMana', 'MaxLevelMana',
      'MinMeleeDmg', 'MaxMeleeDmg', 'MinRangedDmg', 'MaxRangedDmg', 'Armor',
      'MeleeAttackPower', 'RangedAttackPower', 'MeleeBaseAttackTime', 'RangedBaseAttackTime', 'DamageSchool',
      'MinLootGold', 'MaxLootGold', 'LootId', 'PickpocketLootId', 'SkinningLootId',
      'KillCredit1', 'KillCredit2', 'MechanicImmuneMask', 'SchoolImmuneMask',
      'ResistanceHoly', 'ResistanceFire', 'ResistanceNature', 'ResistanceFrost', 'ResistanceShadow', 'ResistanceArcane',
      'SpellListId', 'PetSpellDataId', 'MovementType',
      'TrainerType', 'TrainerSpell', 'TrainerClass', 'TrainerRace', 'TrainerTemplateId',
      'VendorTemplateId', 'GossipMenuId', 'EquipmentTemplateId', 'Civilian', 'AIName'
    ];

    const values = [
      npc.entry, `'${this.escapeString(npc.name)}'`, `'${this.escapeString(npc.subname || '')}'`,
      (npc as any).minlevel || npc.minlevel, (npc as any).maxlevel || npc.maxlevel,
      (npc as any).modelid1 || npc.modelid1, (npc as any).modelid2 || 0, (npc as any).modelid3 || 0, (npc as any).modelid4 || 0,
      (npc as any).factionalliance || npc.faction, (npc as any).factionhorde || npc.faction,
      (npc as any).scale || 1.0, (npc as any).family || 0, (npc as any).creaturetype || npc.type || 0, (npc as any).inhabittype || 3,
      (npc as any).regeneratestats || 3, (npc as any).racialleader || 0,
      (npc as any).npcflags || npc.npcflag, (npc as any).unitflags || 0, (npc as any).dynamicflags || 0, (npc as any).extraflags || 0, (npc as any).creaturetypeflags || 0,
      (npc as any).speedwalk || 1.0, (npc as any).speedrun || 1.14286, (npc as any).unitclass || 0, (npc as any).rank || npc.rank,
      (npc as any).healthmultiplier || 1.0, (npc as any).powermultiplier || 1.0, (npc as any).damagemultiplier || 1.0,
      (npc as any).damagevariance || 1.0, (npc as any).armormultiplier || 1.0, (npc as any).experiencemultiplier || 1.0,
      (npc as any).minlevelhealth || 0, (npc as any).maxlevelhealth || 0, (npc as any).minlevelmana || 0, (npc as any).maxlevelmana || 0,
      (npc as any).minmeleedmg || 0, (npc as any).maxmeleedmg || 0, (npc as any).minrangeddmg || 0, (npc as any).maxrangeddmg || 0, (npc as any).armor || 0,
      (npc as any).meleeattackpower || 0, (npc as any).rangedattackpower || 0,
      (npc as any).meleebaseattacktime || 2000, (npc as any).rangedbaseattacktime || 2000, (npc as any).damageschool || 0,
      (npc as any).minlootgold || 0, (npc as any).maxlootgold || 0, (npc as any).lootid || 0, (npc as any).pickpocketlootid || 0, (npc as any).skinninglootid || 0,
      (npc as any).killcredit1 || 0, (npc as any).killcredit2 || 0, (npc as any).mechanicimmunemask || 0, (npc as any).schoolimmunemask || 0,
      (npc as any).resistanceholy || 0, (npc as any).resistancefire || 0, (npc as any).resistancenature || 0,
      (npc as any).resistancefrost || 0, (npc as any).resistanceshadow || 0, (npc as any).resistancearcane || 0,
      (npc as any).spelllistid || 0, (npc as any).petspelldataid || 0, (npc as any).movementtype || 0,
      (npc as any).trainertype || 0, (npc as any).trainerspell || 0, (npc as any).trainerclass || 0, (npc as any).trainerrace || 0, (npc as any).trainertemplateid || 0,
      (npc as any).vendortemplateid || 0, (npc as any).gossipmenu_id || 0, (npc as any).equipmenttemplateid || 0, (npc as any).civilian || 0,
      `'${this.escapeString((npc as any).ainame || '')}'`
    ];

    return `-- Generated NPC: ${npc.name}\nINSERT INTO creature_template (${fields.join(', ')}) VALUES (${values.join(', ')});`;
  }

  public generateCompleteSQL(items: GameItem[], quests: Quest[], npcs: NPC[]): string {
    const sql = [`-- GMForge Generated Content`, `-- Generated on: ${new Date().toISOString()}`, ''];

    if (items.length > 0) {
      sql.push('-- ITEMS');
      sql.push('-- =====================================');
      items.forEach(item => {
        sql.push(this.generateItemSQL(item));
        sql.push('');
      });
    }

    if (quests.length > 0) {
      sql.push('-- QUESTS');
      sql.push('-- =====================================');
      quests.forEach(quest => {
        sql.push(this.generateQuestSQL(quest));
        sql.push('');
      });
    }

    if (npcs.length > 0) {
      sql.push('-- NPCS');
      sql.push('-- =====================================');
      npcs.forEach(npc => {
        sql.push(this.generateNPCSQL(npc));
        sql.push('');
      });
    }

    return sql.join('\n');
  }

  private escapeString(str: string | undefined | null): string {
    if (!str) return '';
    return String(str).replace(/'/g, "''").replace(/\\/g, '\\\\');
  }

  private getDisplayIdForClass(itemClass: number, subClass: number): number {
    // Basic display ID mapping - this would need to be expanded
    const displayIds: { [key: string]: number } = {
      '2-1': 12290, // One-handed swords
      '2-7': 12298, // One-handed maces
      '2-0': 13262, // One-handed axes
      '4-1': 10027, // Cloth armor
      '4-2': 15471, // Leather armor
      '4-3': 12022, // Mail armor
      '4-4': 11673, // Plate armor
      '0-0': 14551, // Consumables
      '7-0': 8838,  // Trade goods
    };

    return displayIds[`${itemClass}-${subClass}`] || 1305;
  }

  private getInventoryTypeForClass(itemClass: number, subClass: number): number {
    if (itemClass === 2) { // Weapons
      if ([1, 7, 0].includes(subClass)) return 21; // Main hand
      if (subClass === 4) return 17; // Two-hand
    }
    if (itemClass === 4) { // Armor
      if (subClass === 1) return 4; // Cloth
      if (subClass === 2) return 8; // Leather
      if (subClass === 3) return 12; // Mail
      if (subClass === 4) return 16; // Plate
    }
    return 0;
  }
}

export const sqlGenerator = SQLGenerator.getInstance();
