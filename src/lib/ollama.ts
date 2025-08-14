import axios from 'axios';
import type { AxiosResponse } from 'axios';
import type { IncomingMessage } from 'http';

export interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

export interface GameItem {
  entry: number;
  name: string;
  description: string;
  class: number;
  subclass: number;
  quality: number;
  itemlevel: number;
  requiredlevel: number;
  maxcount: number;
  stackable: number;
  sellprice: number;
  buyprice: number;
  bonding: number;
  flags: number;
  stat_type1?: number;
  stat_value1?: number;
  stat_type2?: number;
  stat_value2?: number;
  stat_type3?: number;
  stat_value3?: number;
  stat_type4?: number;
  stat_value4?: number;
  stat_type5?: number;
  stat_value5?: number;
  stat_type6?: number;
  stat_value6?: number;
  stat_type7?: number;
  stat_value7?: number;
  stat_type8?: number;
  stat_value8?: number;
  stat_type9?: number;
  stat_value9?: number;
  stat_type10?: number;
  stat_value10?: number;
}

export interface Quest {
  entry: number;
  method: number;
  zoneorsorting: number;
  skillorsort: number;
  type: number;
  questlevel: number;
  requiredlevel: number;
  title: string;
  details: string;
  objectives: string;
  offerrewardtext: string;
  requestitemstext: string;
  endtext: string;
  rewardmoney: number;
  rewardxp: number;
  rewarditem1?: number;
  rewardamount1?: number;
  rewarditem2?: number;
  rewardamount2?: number;
  rewarditem3?: number;
  rewardamount3?: number;
  rewarditem4?: number;
  rewardamount4?: number;
  prevquestid?: number;
  nextquestid?: number;
}

export interface NPC {
  entry: number;
  name: string;
  subname: string;
  minlevel: number;
  maxlevel: number;
  faction: number;
  npcflag: number;
  rank: number;
  family: number;
  type: number;
  modelid1: number;
  modelid2: number;
  modelid3: number;
  modelid4: number;
  inhabittype: number;
  regeneratehealth: number;
  equipment_id: number;
  civilian: number;
  racialleader: number;
  questitem1?: number;
  questitem2?: number;
  questitem3?: number;
  questitem4?: number;
  questitem5?: number;
  questitem6?: number;
  movementtype: number;
  trainer_type: number;
  trainer_spell: number;
  trainer_class: number;
  trainer_race: number;
}

export class OllamaClient {
  private baseUrl: string;
  private static instance: OllamaClient;
  private timeoutMs: number;
  private keepAlive: string | number;

  private constructor() {
    this.baseUrl = process.env.OLLAMA_HOST || 'http://localhost:11434';
    this.timeoutMs = parseInt(process.env.OLLAMA_TIMEOUT_MS || '120000');
    this.keepAlive = process.env.OLLAMA_KEEP_ALIVE || '10m';
  }

  public static getInstance(): OllamaClient {
    if (!OllamaClient.instance) {
      OllamaClient.instance = new OllamaClient();
    }
    return OllamaClient.instance;
  }

  public async generate(prompt: string, model: string = 'llama3.2'): Promise<string> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/generate`, {
        model,
        prompt,
        stream: false,
        keep_alive: this.keepAlive,
      }, {
        timeout: this.timeoutMs,
        headers: { 'Content-Type': 'application/json' },
      });
      return response.data.response;
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
        try {
          return await this.generateStreaming(prompt, model);
        } catch (e) {
          console.error('Ollama streaming generation error:', e);
        }
      }
      console.error('Ollama generation error:', error);
      throw new Error('Failed to generate content with Ollama');
    }
  }

  private async generateStreaming(prompt: string, model: string): Promise<string> {
    const response: AxiosResponse<IncomingMessage> = await axios.post(`${this.baseUrl}/api/generate`, {
      model,
      prompt,
      stream: true,
      keep_alive: this.keepAlive,
    }, {
      responseType: 'stream',
      timeout: 0, 
      headers: { 'Content-Type': 'application/json' },
    });

    return await new Promise<string>((resolve, reject) => {
      let aggregated = '';
      response.data.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n').filter(Boolean);
        for (const line of lines) {
          try {
            const evt = JSON.parse(line);
            if (evt.response) aggregated += String(evt.response);
            if (evt.done) {
              resolve(aggregated);
            }
          } catch {
          }
        }
      });
      response.data.on('end', () => resolve(aggregated));
      response.data.on('error', (err: any) => reject(err));
    });
  }

  private cleanJsonResponse(response: string): string {
    // Remove thinking sections and explanatory text first
    let cleaned = response.replace(/<think>[\s\S]*?<\/think>/gi, '');
    cleaned = cleaned.replace(/^Here's.*?:\s*/i, '');
    cleaned = cleaned.replace(/^The.*?:\s*/i, '');
    cleaned = cleaned.replace(/^Based on.*?:\s*/i, '');
    cleaned = cleaned.replace(/^Looking at.*?:\s*/i, '');
    cleaned = cleaned.replace(/^I'll create.*?:\s*/i, '');
    
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    const lastObj = cleaned.lastIndexOf('}');
    const lastArr = cleaned.lastIndexOf(']');
    
    let startIndex = -1;
    let endIndex = -1;
    
    if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
      startIndex = firstObj;
      endIndex = lastObj;
    } else if (firstArr !== -1) {
      startIndex = firstArr;
      endIndex = lastArr;
    }
    
    if (startIndex === -1 || endIndex === -1 || startIndex >= endIndex) {
      return cleaned; 
    }
    
    cleaned = cleaned.substring(startIndex, endIndex + 1);
    
    // Remove JavaScript-style comments (// comments) - this is the main issue!
    cleaned = cleaned.replace(/\/\/.*$/gm, '');
    
    // Remove /* block comments */
    cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');
    
    cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1'); 
    cleaned = cleaned.replace(/([{,\[]\s*)(\w+):/g, '$1"$2":'); 
    cleaned = cleaned.replace(/:\s*'([^']*?)'/g, ': "$1"'); 
    cleaned = cleaned.replace(/\\'/g, "'"); 
    cleaned = cleaned.replace(/([^"])\n/g, '$1'); 
    cleaned = cleaned.replace(/\s+/g, ' '); 
    
    // Fix malformed arrays - ensure proper comma separation
    cleaned = cleaned.replace(/}\s*{/g, '},{');
    cleaned = cleaned.replace(/]\s*\[/g, '],[');
    
    // Fix incorrect array usage for single values - convert arrays with single items to the item value
    cleaned = cleaned.replace(/:\s*\[\s*([^,\[\]]+)\s*\]/g, ': $1');
    
    // Fix arrays with multiple descriptive text items - take only the first item for simple fields
    cleaned = cleaned.replace(/:\s*\[\s*"([^"]*)"[^]]*\]/g, ': "$1"');
    cleaned = cleaned.replace(/:\s*\[\s*(\d+)[^]]*\]/g, ': $1');
    
    return cleaned;
  }

  public async generateItem(context: string, requirements: string, model?: string, entryId?: number): Promise<GameItem> {
    const contextSection = context && context.trim() 
      ? `Context: ${context}\n` 
      : '';
    
    const prompt = `
You are an expert World of Warcraft vanilla (1.12) item designer. Generate a single item based on the following requirements.

${contextSection}Requirements: ${requirements}

CRITICAL INSTRUCTIONS:
1. You must respond with ONLY a valid JSON object. No explanations, no extra text, NO COMMENTS!
2. DO NOT use // comments or /* comments */ inside the JSON - they break JSON parsing!
3. READ THE REQUIREMENTS CAREFULLY and match all specified details EXACTLY
4. If a level requirement is specified, use THAT EXACT level, not a different one
5. If specific stats are mentioned (spell power, mana regen, etc.), include those stats
6. Match the item type requested (staff, weapon, armor, etc.)
7. NO thinking sections like <think></think> - just pure JSON!
8. GENERATE ALL VALUES DYNAMICALLY - DO NOT copy template placeholders!
9. CREATE a unique name, description, and calculate realistic prices based on item level/quality
10. The JSON template below is just structure - REPLACE ALL VALUES with appropriate ones!

REQUIREMENTS PARSING EXAMPLES (FOLLOW EXACTLY):
- "level 10 requirement" → set "requiredlevel": 10 AND "itemlevel": 10
- "level 40 requirement" → set "requiredlevel": 40 AND "itemlevel": 40  
- "level 60 requirement" → set "requiredlevel": 60 AND "itemlevel": 60
- "+spell power" → use stat_type1: 45 (spell power) with appropriate value
- "mana regeneration" → use stat_type2: 43 (mana regen) with appropriate value  
- "rare" → set "quality": 3
- "staff" → set "class": 2, "subclass": 10, "inventorytype": 17

⚠️ CRITICAL: ALWAYS use the EXACT level number from the prompt! Do NOT use template values!

JSON FORMAT - GENERATE ALL VALUES DYNAMICALLY (these are just examples of the structure):

{
  "entry": ${entryId || 100000},
  "name": "GENERATE_UNIQUE_NAME_HERE",
  "description": "GENERATE_UNIQUE_DESCRIPTION_HERE", 
  "class": 2,
  "subclass": 10,
  "quality": 3,
  "itemlevel": USE_REQUIRED_LEVEL_FROM_PROMPT,
  "requiredlevel": USE_EXACT_LEVEL_FROM_PROMPT,
  "maxcount": 1,
  "stackable": 0,
  "sellprice": CALCULATE_BASED_ON_ITEM_LEVEL_AND_QUALITY,
  "buyprice": CALCULATE_AS_HALF_OF_SELLPRICE,
  "bonding": 2,
  "flags": 0,
  "inventorytype": 17,
  "material": 2,
  "displayid": 12345,
  "stat_type1": 45,
  "stat_value1": GENERATE_APPROPRIATE_SPELL_POWER_VALUE,
  "stat_type2": 43,
  "stat_value2": GENERATE_APPROPRIATE_MANA_REGEN_VALUE,
  "stat_type3": 5,
  "stat_value3": GENERATE_APPROPRIATE_INTELLECT_VALUE,
  "stat_type4": 0,
  "stat_value4": 0,
  "stat_type5": 0,
  "stat_value5": 0,
  "stat_type6": 0,
  "stat_value6": 0,
  "stat_type7": 0,
  "stat_value7": 0,
  "stat_type8": 0,
  "stat_value8": 0,
  "stat_type9": 0,
  "stat_value9": 0,
  "stat_type10": 0,
  "stat_value10": 0,
  "dmg_min1": 55,
  "dmg_max1": 103,
  "dmg_type1": 0,
  "dmg_min2": 0,
  "dmg_max2": 0,
  "dmg_type2": 0,
  "dmg_min3": 0,
  "dmg_max3": 0,
  "dmg_type3": 0,
  "dmg_min4": 0,
  "dmg_max4": 0,
  "dmg_type4": 0,
  "dmg_min5": 0,
  "dmg_max5": 0,
  "dmg_type5": 0,
  "delay": 3400,
  "armor": 0,
  "holy_res": 0,
  "fire_res": 0,
  "nature_res": 0,
  "frost_res": 0,
  "shadow_res": 0,
  "arcane_res": 0,
  "block": 0,
  "spellid_1": 0,
  "spelltrigger_1": 0,
  "spellcharges_1": 0,
  "spellcooldown_1": -1,
  "spellcategory_1": 0,
  "spellid_2": 0,
  "spelltrigger_2": 0,
  "spellcharges_2": 0,
  "spellcooldown_2": -1,
  "spellcategory_2": 0,
  "spellid_3": 0,
  "spelltrigger_3": 0,
  "spellcharges_3": 0,
  "spellcooldown_3": -1,
  "spellcategory_3": 0,
  "spellid_4": 0,
  "spelltrigger_4": 0,
  "spellcharges_4": 0,
  "spellcooldown_4": -1,
  "spellcategory_4": 0,
  "spellid_5": 0,
  "spelltrigger_5": 0,
  "spellcharges_5": 0,
  "spellcooldown_5": -1,
  "spellcategory_5": 0,
  "allowableclass": -1,
  "allowablerace": -1,
  "maxdurability": 120,
  "sheath": 2,
  "randomProperty": 0,
  "bagfamily": 0,
  "containerslots": 0,
  "requiredskill": 0,
  "requiredskillrank": 0,
  "requiredspell": 0,
  "requiredhonorrank": 0,
  "requiredcityrank": 0,
  "requiredreputationfaction": 0,
  "requiredreputationrank": 0,
  "ammo_type": 0,
  "rangedmodrange": 0,
  "area": 0,
  "map": 0,
  "duration": 0,
  "extraflags": 0
}

CRITICAL: FOLLOW REQUIREMENTS EXACTLY! The above JSON is just a template - you MUST modify ALL values to match the user's requirements!

Field constraints:
- entry: Use ${entryId || 100000}+ (unique number)
- class: 0=consumable,2=weapon,4=armor,7=trade_goods
- quality: 0=poor,1=common,2=uncommon,3=rare,4=epic,5=legendary
- inventorytype: 1=head,5=chest,7=legs,8=feet,10=hands,13=weapon,17=two_hand,21=main_hand
- material: -1=consumable,1=metal,2=wood,6=plate,7=cloth,8=leather
- stat_type: 3=agility,4=strength,5=intellect,6=spirit,7=stamina,12=defense,13=dodge,14=parry,15=block,16=hit_melee,17=hit_ranged,18=hit_spell,19=crit_melee,20=crit_ranged,21=crit_spell,35=resilience,36=haste_melee,37=haste_ranged,38=haste_spell,43=mana_regen,44=armor_penetration,45=spell_power
- dmg_type: 0=physical,1=holy,2=fire,3=nature,4=frost,5=shadow,6=arcane
- spelltrigger: 0=use,1=on_equip,2=chance_on_hit,4=soulstone,6=learn_spell_id
- bonding: 0=no_bind,1=bind_on_pickup,2=bind_on_equip,3=bind_on_use,4=quest_item
- sheath: 0=none,1=two_hand_weapon,2=staff,3=one_hand,4=shield,5=enchanter_rod,6=off_hand

DYNAMIC VALUE EXAMPLES:
- NAME: Generate creative names like "Celestial Moonwood Staff", "Arcane Conduit of Power", "Staff of Ethereal Wisdom"
- DESCRIPTION: Create immersive flavor text matching the item's magical properties and rarity
- PRICES: Calculate realistically based on ACTUAL item level:
  * Level 10 rare staff: sellprice ~200-500, buyprice = sellprice/2
  * Level 40 rare staff: sellprice ~15000-25000, buyprice = sellprice/2
  * Level 60 rare staff: sellprice ~50000-100000, buyprice = sellprice/2
  * Quality affects price: poor=cheap, rare=expensive, epic=very expensive

REMEMBER: 
- If user says "level 10 requirement" → set requiredlevel: 10 AND itemlevel: 10
- If user says "level 40 requirement" → set requiredlevel: 40 AND itemlevel: 40  
- If user says "+spell power" → include stat_type: 45 with appropriate value  
- If user says "mana regeneration" → include stat_type: 43 with appropriate value

DO NOT USE TEMPLATE VALUES - GENERATE EVERYTHING FRESH!
`;

    let response = '';
    try {
      response = await this.generate(prompt, model);
      let cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      cleanResponse = this.cleanJsonResponse(cleanResponse);
      
      console.log('Cleaned item response length:', cleanResponse.length);
      const parsedResult = JSON.parse(cleanResponse);
      
      // Validate the result has required fields
      if (!parsedResult.entry || !parsedResult.name) {
        throw new Error('Generated item missing required fields (entry, name)');
      }
      
      // Ensure numeric fields are numbers, not arrays or strings
      const numericFields = ['entry', 'class', 'quality', 'itemlevel', 'requiredlevel'];
      for (const field of numericFields) {
        if (parsedResult[field] && typeof parsedResult[field] !== 'number') {
          parsedResult[field] = parseInt(parsedResult[field]) || 0;
        }
      }
      
      return parsedResult;
    } catch (error) {
      console.error('Error generating item:', error);
      console.error('Raw response that failed to parse:', response);
      throw new Error('Failed to generate item');
    }
  }

  public async generateQuest(context: string, requirements: string, model?: string, entryId?: number): Promise<Quest> {
    const contextSection = context && context.trim() 
      ? `Context: ${context}\n` 
      : '';
    
    const prompt = `
You are an expert World of Warcraft vanilla (1.12) quest designer. Generate a single quest based on the following requirements.

${contextSection}Requirements: ${requirements}

CRITICAL: You must respond with ONLY a valid JSON object. Do not include explanations, arrays for single values, or extra text.

Use this EXACT format (replace values, keep structure):

{
  "entry": ${entryId || 100000},
  "method": 2,
  "zoneorsorting": 14,
  "type": 0,
  "questlevel": 40,
  "minlevel": 35,
  "maxlevel": 0,
  "title": "Quest Title Here",
  "details": "A detailed description of the quest explaining what the player needs to do and why it matters to the story.",
  "objectives": "Objective summary: Kill 12 Shadowmaw Bears and collect 8 Crystal Shards.",
  "offerrewardtext": "Excellent work! You have proven yourself capable of handling these dangerous creatures.",
  "requestitemstext": "Have you completed the task I asked of you?",
  "endtext": "Return to the quest giver when complete.",
  "objectivetext1": "Shadowmaw Bears slain",
  "objectivetext2": "Crystal Shards collected",
  "objectivetext3": "",
  "objectivetext4": "",
  "questflags": 8,
  "specialflags": 0,
  "suggestedplayers": 1,
  "limittime": 0,
  "requiredclasses": 0,
  "requiredraces": 0,
  "requiredskill": 0,
  "requiredskillvalue": 0,
  "requiredminfaction": 0,
  "requiredminrepvalue": 0,
  "requiredmaxfaction": 0,
  "requiredmaxrepvalue": 0,
  "reqitemid1": 0,
  "reqitemcount1": 0,
  "reqitemid2": 0,
  "reqitemcount2": 0,
  "reqitemid3": 0,
  "reqitemcount3": 0,
  "reqitemid4": 0,
  "reqitemcount4": 0,
  "reqsourceid1": 0,
  "reqsourcecount1": 0,
  "reqsourceid2": 0,
  "reqsourcecount2": 0,
  "reqsourceid3": 0,
  "reqsourcecount3": 0,
  "reqsourceid4": 0,
  "reqsourcecount4": 0,
  "reqcreatureorgoid1": 12345,
  "reqcreatureorgocount1": 12,
  "reqcreatureorgoid2": 0,
  "reqcreatureorgocount2": 0,
  "reqcreatureorgoid3": 0,
  "reqcreatureorgocount3": 0,
  "reqcreatureorgoid4": 0,
  "reqcreatureorgocount4": 0,
  "reqspellcast1": 0,
  "reqspellcast2": 0,
  "reqspellcast3": 0,
  "reqspellcast4": 0,
  "rewordrqmoney": 15000,
  "rewmoneyatlevel": 25000,
  "rewitemid1": 0,
  "rewitemcount1": 0,
  "rewitemid2": 0,
  "rewitemcount2": 0,
  "rewitemid3": 0,
  "rewitemcount3": 0,
  "rewitemid4": 0,
  "rewitemcount4": 0,
  "rewchoiceitemid1": 12346,
  "rewchoiceitemcount1": 1,
  "rewchoiceitemid2": 12347,
  "rewchoiceitemcount2": 1,
  "rewchoiceitemid3": 0,
  "rewchoiceitemcount3": 0,
  "rewchoiceitemid4": 0,
  "rewchoiceitemcount4": 0,
  "rewchoiceitemid5": 0,
  "rewchoiceitemcount5": 0,
  "rewchoiceitemid6": 0,
  "rewchoiceitemcount6": 0,
  "rewrepfaction1": 72,
  "rewrepvalue1": 250,
  "rewrepfaction2": 0,
  "rewrepvalue2": 0,
  "rewrepfaction3": 0,
  "rewrepvalue3": 0,
  "rewrepfaction4": 0,
  "rewrepvalue4": 0,
  "rewrepfaction5": 0,
  "rewrepvalue5": 0,
  "rewspell": 0,
  "rewspellcast": 0,
  "rewmailtemplateid": 0,
  "rewmaildelaysecs": 0,
  "nextquestinchain": 0,
  "prevquestid": 0,
  "exclusivegroup": 0,
  "pointmapid": 0,
  "pointx": 0.0,
  "pointy": 0.0,
  "pointopt": 0,
  "detailsemote1": 1,
  "detailsemote2": 0,
  "detailsemote3": 0,
  "detailsemote4": 0,
  "detailsemotedelay1": 0,
  "detailsemotedelay2": 0,
  "detailsemotedelay3": 0,
  "detailsemotedelay4": 0,
  "incompleteemote": 6,
  "completeemote": 3,
  "offerrewardemote1": 4,
  "offerrewardemote2": 0,
  "offerrewardemote3": 0,
  "offerrewardemote4": 0,
  "offerrewardemotedelay1": 0,
  "offerrewardemotedelay2": 0,
  "offerrewardemotedelay3": 0,
  "offerrewardemotedelay4": 0,
  "startscript": 0,
  "completescript": 0
}

Field constraints:
- entry: Use ${entryId || 100000}+ (unique number)
- method: 0=autocomplete,1=bring_items,2=kill_monsters,3=cast_spell
- type: 0=elite,1=life,2=pvp,21=group,41=raid,62=dungeon,81=worldevent
- zoneorsorting: Zone ID or sorting category (1-4000)
- questflags: 8=sharable,16=exploration,32=raid,64=tbc,128=daily
- emotes: 1=talk,2=bow,3=wave,4=cheer,5=exclamation,6=question,25=point
- For kill quests: Set reqcreatureorgoid and reqcreatureorgocount
- For item collection: Set reqitemid and reqitemcount
- For delivery quests: Use method 1 with reqitemid
- For exploration: Set questflags 16 with pointmapid/pointx/pointy
- Reputation rewards: Use faction IDs (72=Stormwind, 76=Orgrimmar, etc.)
- Money rewards in copper: 1g = 10000 copper
- Generate realistic vanilla WoW values based on quest level and type
- Use 0 for unused reward/requirement slots
`;

    let response = '';
    try {
      response = await this.generate(prompt, model);
      let cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      
     
      cleanResponse = this.cleanJsonResponse(cleanResponse);
      
      console.log('Cleaned quest response length:', cleanResponse.length);
      console.log('Quest response preview:', cleanResponse.substring(0, 200) + '...');
      
      return JSON.parse(cleanResponse);
    } catch (error) {
      console.error('Error generating quest:', error);
      console.error('Raw response that failed to parse:', response);
      throw new Error('Failed to generate quest');
    }
  }

  public async generateNPC(context: string, requirements: string, model?: string, entryId?: number): Promise<NPC> {
    const contextSection = context && context.trim() 
      ? `Context: ${context}\n` 
      : '';
    
    const prompt = `
You are an expert World of Warcraft vanilla (1.12) NPC designer. Generate a single NPC based on the following requirements.

${contextSection}Requirements: ${requirements}

CRITICAL: You must respond with ONLY a valid JSON object. Do not include explanations, arrays for single values, or extra text.

Use this EXACT format (replace values, keep structure):

{
  "entry": ${entryId || 100000},
  "name": "NPC Name Here",
  "subname": "NPC Title or Role",
  "minlevel": 35,
  "maxlevel": 40,
  "modelid1": 12345,
  "modelid2": 0,
  "modelid3": 0,
  "modelid4": 0,
  "factionalliance": 55,
  "factionhorde": 85,
  "scale": 1.0,
  "family": 0,
  "creaturetype": 6,
  "inhabittype": 3,
  "regeneratestats": 3,
  "racialleader": 0,
  "npcflags": 2,
  "unitflags": 0,
  "dynamicflags": 0,
  "extraflags": 0,
  "creaturetypeflags": 0,
  "speedwalk": 1.0,
  "speedrun": 1.14286,
  "unitclass": 8,
  "rank": 0,
  "healthmultiplier": 1.0,
  "powermultiplier": 1.0,
  "damagemultiplier": 1.0,
  "damagevariance": 1.0,
  "armormultiplier": 1.0,
  "experiencemultiplier": 1.0,
  "minlevelhealth": 1500,
  "maxlevelhealth": 2200,
  "minlevelmana": 800,
  "maxlevelmana": 1200,
  "minmeleedmg": 45.0,
  "maxmeleedmg": 65.0,
  "minrangeddmg": 0.0,
  "maxrangeddmg": 0.0,
  "armor": 2400,
  "meleeattackpower": 180,
  "rangedattackpower": 0,
  "meleebaseattacktime": 2000,
  "rangedbaseattacktime": 2000,
  "damageschool": 0,
  "minlootgold": 500,
  "maxlootgold": 1500,
  "lootid": 0,
  "pickpocketlootid": 0,
  "skinninglootid": 0,
  "killcredit1": 0,
  "killcredit2": 0,
  "mechanicimmunemask": 0,
  "schoolimmunemask": 0,
  "resistanceholy": 0,
  "resistancefire": 15,
  "resistancenature": 0,
  "resistancefrost": 0,
  "resistanceshadow": 10,
  "resistancearcane": 0,
  "spelllistid": 0,
  "petspelldataid": 0,
  "movementtype": 0,
  "trainertype": 0,
  "trainerspell": 0,
  "trainerclass": 0,
  "trainerrace": 0,
  "trainertemplateid": 0,
  "vendortemplateid": 0,
  "gossipmenu_id": 0,
  "equipmenttemplateid": 0,
  "civilian": 0,
  "ainame": ""
}

Field constraints:
- entry: Use ${entryId || 100000}+ (unique number)
- creaturetype: 0=beast,1=dragonkin,2=demon,3=elemental,4=giant,5=undead,6=humanoid,7=critter,8=mechanical,9=not_specified
- inhabittype: 1=ground,2=water,3=ground_and_water,4=air,7=all
- npcflags: 1=gossip,2=questgiver,4=trainer,16=innkeeper,128=vendor,4096=repair,131072=banker,8192=flightmaster
- unitclass: 0=warrior,1=paladin,2=rogue,4=ranger,8=mage
- rank: 0=normal,1=elite,2=rare_elite,3=boss,4=rare
- damageschool: 0=physical,1=holy,2=fire,3=nature,4=frost,5=shadow,6=arcane
- movementtype: 0=idle,1=random,2=waypoint
- trainertype: 0=class,1=mounts,2=tradeskills,3=pets
- For hostile NPCs: Set appropriate damage, armor, and health values
- For friendly NPCs: Set npcflags for their role (vendor, trainer, etc.)
- For elite/boss NPCs: Increase multipliers and add resistances
- Generate realistic vanilla WoW values based on level and rank
- Use 0 for unused fields (loot tables, spell lists, etc.)
`;

    let response = '';
    try {
      response = await this.generate(prompt, model);
      let cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      cleanResponse = this.cleanJsonResponse(cleanResponse);
      
      console.log('Cleaned NPC response length:', cleanResponse.length);
      return JSON.parse(cleanResponse);
    } catch (error) {
      console.error('Error generating NPC:', error);
      console.error('Raw response that failed to parse:', response);
      throw new Error('Failed to generate NPC');
    }
  }

  public async generateQuestChain(context: string, requirements: string, model?: string, startingEntryId?: number): Promise<Quest[]> {
    const contextSection = context && context.trim() 
      ? `Context: ${context}\n` 
      : '';
    
    const prompt = `
You are an expert World of Warcraft vanilla (1.12) quest designer. Generate a quest chain (2-5 quests) based on the following requirements.

${contextSection}Requirements: ${requirements}

CRITICAL QUEST CHAIN RULES:
1. First quest: PrevQuestId = 0, NextQuestInChain = [second_quest_id]
2. Middle quests: PrevQuestId = [previous_quest_id], NextQuestInChain = [next_quest_id]  
3. Last quest: PrevQuestId = [previous_quest_id], NextQuestInChain = 0
4. Each quest should have a different entry ID starting from ${startingEntryId || 100000} (${startingEntryId || 100000}, ${(startingEntryId || 100000) + 1}, ${(startingEntryId || 100000) + 2}, etc.)
5. Include specific location references in quest details if locations are mentioned in requirements
6. Use appropriate ZoneOrSort values for each location

Generate a realistic quest chain that fits vanilla WoW balance and lore.

Respond with ONLY a valid JSON array of quest objects. Each quest object must have ALL these fields (use 0 for unused fields):

[
  {
    "entry": ${startingEntryId || 100000},
    "title": "[quest_title]",
    "details": "[quest_description_text]",
    "objectives": "[quest_objectives_text]",
    "offerrewardtext": "[quest_completion_text]",
    "requestitemstext": "[quest_progress_text]",
    "endtext": "[quest_end_text]",
    "questlevel": [recommended_level],
    "minlevel": [minimum_level],
    "questflags": [quest_flags_number],
    "type": [quest_type_0_normal_1_group_21_daily_etc],
    "suggestedplayers": [0_for_solo_or_group_size],
    "limittime": [time_limit_in_seconds_or_0],
    "rewardreqmoney": [required_money_or_0],
    "rewardmoney": [money_reward],
    "rewarditem1": [item_id_or_0], "rewardamount1": [amount_or_0],
    "rewarditem2": [item_id_or_0], "rewardamount2": [amount_or_0],
    "rewarditem3": [item_id_or_0], "rewardamount3": [amount_or_0],
    "rewarditem4": [item_id_or_0], "rewardamount4": [amount_or_0],
    "rewardchoiceitem1": [choice_item_id_or_0], "rewardchoiceamount1": [amount_or_0],
    "rewardchoiceitem2": [choice_item_id_or_0], "rewardchoiceamount2": [amount_or_0],
    "rewardchoiceitem3": [choice_item_id_or_0], "rewardchoiceamount3": [amount_or_0],
    "rewardchoiceitem4": [choice_item_id_or_0], "rewardchoiceamount4": [amount_or_0],
    "nextquestinchain": [next_quest_entry_or_0],
    "prevquestid": [previous_quest_entry_or_0],
    "exclusivegroup": [exclusive_group_id_or_0]
  }
]

Use realistic vanilla WoW values and quest IDs starting from 100000+. Make sure chain links are correct!
`;

    let response = '';
    try {
      response = await this.generate(prompt, model || 'llama3.2');
      let cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      cleanResponse = this.cleanJsonResponse(cleanResponse);
      
      console.log('Cleaned quest chain response length:', cleanResponse.length);
      const questChain = JSON.parse(cleanResponse);
      
      if (!Array.isArray(questChain)) {
        throw new Error('Quest chain response must be an array');
      }
      
      return questChain;
    } catch (error) {
      console.error('Error generating quest chain:', error);
      console.error('Raw response that failed to parse:', response);
      throw new Error('Failed to generate quest chain');
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      console.error('Ollama connection test failed:', error);
      return false;
    }
  }

  public async getAvailableModels(): Promise<Array<{ name: string; size: number }>> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`);
      return response.data.models?.map((model: any) => ({ name: model.name, size: model.size })) || [];
    } catch (error) {
      console.error('Error fetching available models:', error);
      return [];
    }
  }
}

export const ollamaClient = OllamaClient.getInstance();
