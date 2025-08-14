'use client';

import { useState, useEffect } from 'react';
import { 
  Search, Package, Users, MapPin, Filter, Copy, Check, 
  ExternalLink, Star, Zap, Crown, Gift, Sword, Shield,
  Plus, Terminal, User, Globe, ChevronLeft, ChevronRight, Sparkles, ChevronDown
} from 'lucide-react';
import Link from 'next/link';

type ContentType = 'items' | 'quests' | 'npcs';

interface Item {
  entry: number;
  name: string;
  description?: string;
  quality: number;
  itemlevel?: number;
  class: number;
  subclass: number;
  buyprice?: number;
  sellprice?: number;
  requiredlevel?: number;
  inventorytype?: number;
}

interface Quest {
  entry: number;
  title: string;
  details?: string;
  objectives?: string;
  questlevel: number;
  minlevel: number;
  questflags: number;
  rewordreqmoney?: number;
  type?: number;
  nextquestinchain?: number;
  prevquestinchain?: number;
}

interface NPC {
  entry: number;
  name: string;
  subname?: string;
  minlevel: number;
  maxlevel: number;
  npcflag: number;
  faction: number;
  npcflags?: number;
}

const qualityColors: { [key: number]: string } = {
  0: 'text-gray-500 border-gray-300', // Poor (Gray)
  1: 'text-gray-900 border-gray-400', // Common (White)
  2: 'text-green-600 border-green-400', // Uncommon (Green)
  3: 'text-blue-600 border-blue-400', // Rare (Blue)
  4: 'text-purple-600 border-purple-400', // Epic (Purple)
  5: 'text-orange-600 border-orange-400', // Legendary (Orange)
  6: 'text-red-600 border-red-400', // Artifact (Red)
};

const qualityNames: { [key: number]: string } = {
  0: 'Poor',
  1: 'Common',
  2: 'Uncommon',
  3: 'Rare',
  4: 'Epic',
  5: 'Legendary',
  6: 'Artifact',
};

const itemClassNames: { [key: number]: string } = {
  0: 'Consumable',
  1: 'Container',
  2: 'Weapon',
  4: 'Armor',
  5: 'Reagent',
  6: 'Projectile',
  7: 'Trade Goods',
  9: 'Recipe',
  11: 'Quiver',
  12: 'Quest',
  13: 'Key',
  15: 'Miscellaneous',
};

const inventoryTypeNames: { [key: number]: string } = {
  0: 'Non-equipable',
  1: 'Head', 2: 'Neck', 3: 'Shoulder', 4: 'Body', 5: 'Chest',
  6: 'Waist', 7: 'Legs', 8: 'Feet', 9: 'Wrists', 10: 'Hands',
  11: 'Finger', 12: 'Trinket', 13: 'One-Hand', 14: 'Shield',
  15: 'Ranged', 16: 'Back', 17: 'Two-Hand', 18: 'Bag',
  19: 'Tabard', 20: 'Robe', 21: 'Main Hand', 22: 'Off Hand',
  23: 'Holdable', 24: 'Ammo', 25: 'Thrown', 26: 'Ranged (Right)',
};

// Category definitions based on database schema
const itemCategories = {
  all: 'All Items',
  armor: 'Armor (class=4)',
  weapons: 'Weapons (class=2)', 
  consumables: 'Consumables (class=0)',
  trade_goods: 'Trade Goods (class=7)',
  reagents: 'Reagents (class=5)',
  projectiles: 'Projectiles (class=6)',
  quiver: 'Quiver (class=11)',
  recipe: 'Recipe (class=9)',
  gem: 'Gem (class=3)',
  miscellaneous: 'Miscellaneous (class=15)',
  // Quality filters
  poor: 'Poor Quality (quality=0)',
  common: 'Common Quality (quality=1)',
  uncommon: 'Uncommon Quality (quality=2)',
  rare: 'Rare Quality (quality=3)',
  epic: 'Epic Quality (quality=4)',
  legendary: 'Legendary Quality (quality=5)',
  // Inventory type filters  
  head: 'Head Armor (inventorytype=1)',
  chest: 'Chest Armor (inventorytype=5)',
  legs: 'Leg Armor (inventorytype=7)',
  feet: 'Feet Armor (inventorytype=8)',
  hands: 'Hand Armor (inventorytype=10)',
  weapons_main: 'Main Hand Weapons (inventorytype=21)',
  weapons_two_hand: 'Two-Hand Weapons (inventorytype=17)',
  shields: 'Shields (inventorytype=14)',
  ranged: 'Ranged Weapons (inventorytype=15)',
};

const questCategories = {
  all: 'All Quests',
  // Quest types based on Type field
  elite: 'Elite Quests (type=1)',
  life: 'Life Quests (type=21)',
  pvp: 'PvP Quests (type=41)', 
  raid: 'Raid Quests (type=62)',
  dungeon: 'Dungeon Quests (type=81)',
  world_event: 'World Event (type=82)',
  legendary: 'Legendary Quests (type=83)',
  escort: 'Escort Quests (type=84)',
  heroic: 'Heroic Quests (type=85)',
  // Level ranges
  low_level: 'Low Level (1-20)',
  mid_level: 'Mid Level (21-40)', 
  high_level: 'High Level (41-60)',
  // Chain quests
  chain_quests: 'Chain Quests',
};

const npcCategories = {
  all: 'All NPCs',
  // Creature types based on CreatureType field
  beast: 'Beast (type=1)',
  dragonkin: 'Dragonkin (type=2)',
  demon: 'Demon (type=3)', 
  elemental: 'Elemental (type=4)',
  giant: 'Giant (type=5)',
  undead: 'Undead (type=6)',
  humanoid: 'Humanoid (type=7)',
  critter: 'Critter (type=8)',
  mechanical: 'Mechanical (type=9)',
  not_specified: 'Not specified (type=10)',
  totem: 'Totem (type=11)',
  non_combat_pet: 'Non-combat Pet (type=12)',
  gas_cloud: 'Gas Cloud (type=13)',
  // NPC flags for functionality
  gossip: 'Gossip NPCs (npcflag&1)',
  questgiver: 'Quest Givers (npcflag&2)', 
  vendor: 'Vendors (npcflag&4)',
  flight_master: 'Flight Master (npcflag&8)',
  trainer: 'Trainers (npcflag&16)',
  spirit_healer: 'Spirit Healer (npcflag&32)',
  spirit_guide: 'Spirit Guide (npcflag&64)',
  innkeeper: 'Innkeeper (npcflag&128)',
  banker: 'Banker (npcflag&256)',
  auctioneer: 'Auctioneer (npcflag&2097152)',
  // Rank based
  normal: 'Normal (rank=0)',
  elite: 'Elite (rank=1)', 
  rare_elite: 'Rare Elite (rank=2)',
  boss: 'Boss (rank=3)',
};

export default function BrowsePage() {
  const [contentType, setContentType] = useState<ContentType>('items');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['all']);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [pageSize] = useState(24);
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isAiSearching, setIsAiSearching] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        search: searchTerm,
        limit: pageSize.toString(),
        categories: selectedCategories.join(',')
      });
      const response = await fetch(`/api/browse/${contentType}?${params}`);
      if (response.ok) {
        const result = await response.json();
        setData(result.data || []);
        setTotalPages(result.totalPages || 1);
        setTotalCount(result.totalCount || 0);
      }
    } catch (error) {
      console.error(`Error fetching ${contentType}:`, error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [contentType, page, selectedCategories]);

  useEffect(() => {
    setSelectedCategories(['all']);
    setPage(1);
  }, [contentType]);

  const handleSearch = () => {
    setPage(1);
    setShowSuggestions(false);
    fetchData();
  };

  const handleAiSearch = async () => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setAiSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsAiSearching(true);
    try {
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchTerm,
          type: contentType,
          limit: 8
        })
      });

      if (response.ok) {
        const result = await response.json();
        setAiSuggestions(result.suggestions || []);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error('AI search error:', error);
    } finally {
      setIsAiSearching(false);
    }
  };

  const selectSuggestion = (suggestion: any) => {
    setSearchTerm(suggestion.name);
    setShowSuggestions(false);
    if (suggestion.type !== contentType) {
      setContentType(suggestion.type);
    }
    setTimeout(() => {
      setPage(1);
      fetchData();
    }, 100);
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(type);
      setTimeout(() => setCopiedItem(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const formatPrice = (copper: number) => {
    if (!copper) return '0c';
    const gold = Math.floor(copper / 10000);
    const silver = Math.floor((copper % 10000) / 100);
    const remainingCopper = copper % 100;
    
    let result = '';
    if (gold > 0) result += `${gold}g `;
    if (silver > 0) result += `${silver}s `;
    if (remainingCopper > 0 || result === '') result += `${remainingCopper}c`;
    
    return result.trim();
  };

  const renderItemCard = (item: Item) => (
    <div key={item.entry} className={`group relative bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 overflow-hidden ${qualityColors[item.quality]?.includes('border-') ? qualityColors[item.quality] : 'border-l-4 border-gray-400'}`}>
      <div className={`absolute top-0 left-0 right-0 h-1 ${qualityColors[item.quality]?.replace('border-', 'bg-') || 'bg-gray-400'}`} />
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className={`p-1.5 rounded-lg ${qualityColors[item.quality]?.replace('border-', 'bg-').replace('text-', 'bg-') || 'bg-gray-100'}`}>
                <Package className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className={`font-bold text-lg truncate ${qualityColors[item.quality]?.split(' ')[0] || 'text-gray-900'}`}>
                  {item.name}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                    #{item.entry}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${item.quality >= 2 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                    {qualityNames[item.quality] || 'Unknown'}
                  </span>
                  {item.itemlevel && (
                    <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                      iLvl {item.itemlevel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.additem ${item.entry}`, `item-${item.entry}`);
              }}
              className={`p-2 rounded-lg text-xs font-medium transition-colors ${copiedItem === `item-${item.entry}` ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
              title="Copy add item command"
            >
              {copiedItem === `item-${item.entry}` ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
            <Link href={`/browse/items/${item.entry}`} className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors" title="View details">
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {item.description && (
          <div className="mb-4">
            <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">{item.description}</p>
          </div>
        )}

        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2">
              <Sword className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-500">Type</span>
            </div>
            <span className="text-sm font-medium text-gray-900">{itemClassNames[item.class] || `Class ${item.class}`}</span>
          </div>
          
          {item.inventorytype !== undefined && item.inventorytype > 0 && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">Slot</span>
              </div>
              <span className="text-sm font-medium text-gray-900">{inventoryTypeNames[item.inventorytype] || `Slot ${item.inventorytype}`}</span>
            </div>
          )}
          
          {item.requiredlevel && item.requiredlevel > 0 && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-orange-400" />
                <span className="text-sm text-gray-500">Required Level</span>
              </div>
              <span className="text-sm font-medium text-orange-600">{item.requiredlevel}</span>
            </div>
          )}
          
          {(item.buyprice || item.sellprice) && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-yellow-500" />
                <span className="text-sm text-gray-500">Value</span>
              </div>
              <span className="text-sm font-medium text-yellow-600">
                {formatPrice(item.sellprice || item.buyprice || 0)}
              </span>
            </div>
          )}
        </div>

            
        <div className="border-t border-gray-100 pt-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">GM Commands</div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.additem ${item.entry} 1`, `additem-${item.entry}`);
              }}
              className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${copiedItem === `additem-${item.entry}` ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              title="Copy 'add 1 item' command"
            >
              {copiedItem === `additem-${item.entry}` ? <Check className="h-3 w-3 mr-1" /> : <Plus className="h-3 w-3 mr-1" />}
              Add 1
            </button>
          
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.additem ${item.entry} 5`, `additem5-${item.entry}`);
              }}
              className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${copiedItem === `additem5-${item.entry}` ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              title="Copy 'add 5 items' command"
            >
              {copiedItem === `additem5-${item.entry}` ? <Check className="h-3 w-3 mr-1" /> : <Plus className="h-3 w-3 mr-1" />}
              Add 5
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderQuestCard = (quest: Quest) => (
    <div key={quest.entry} className="group relative bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 overflow-hidden border-l-4 border-amber-400">
      <div className="absolute top-0 left-0 right-0 h-1 bg-amber-400" />
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-amber-100">
                <MapPin className="h-4 w-4 text-amber-700" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg truncate text-amber-700">
                  {quest.title}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                    #{quest.entry}
                  </span>
                  <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                    Level {quest.questlevel}
                  </span>
                  {quest.minlevel > 0 && (
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                      Min {quest.minlevel}
                    </span>
                  )}
                  {quest.nextquestinchain && (
                    <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                      Chain Quest
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.quest add ${quest.entry}`, `quest-${quest.entry}`);
              }}
              className={`p-2 rounded-lg text-xs font-medium transition-colors ${copiedItem === `quest-${quest.entry}` ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
              title="Copy add quest command"
            >
              {copiedItem === `quest-${quest.entry}` ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
            <Link href={`/browse/quests/${quest.entry}`} className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors" title="View details">
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {quest.details && (
          <div className="mb-4">
            <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">{quest.details}</p>
          </div>
        )}

        {(quest.nextquestinchain || quest.prevquestinchain) && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
            <div className="text-xs font-medium text-amber-800 mb-2 uppercase tracking-wide">Quest Chain</div>
            <div className="text-sm text-amber-700 space-y-1">
              {quest.prevquestinchain && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Previous:</span>
                  <span className="font-medium">#{quest.prevquestinchain}</span>
                </div>
              )}
              {quest.nextquestinchain && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Next:</span>
                  <span className="font-medium">#{quest.nextquestinchain}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-400" />
              <span className="text-sm text-gray-500">Quest Level</span>
            </div>
            <span className="text-sm font-medium text-amber-600">{quest.questlevel}</span>
          </div>
          
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-400" />
              <span className="text-sm text-gray-500">Min Level</span>
            </div>
            <span className="text-sm font-medium text-blue-600">{quest.minlevel}</span>
          </div>
          
          {quest.type !== undefined && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">Type</span>
              </div>
              <span className="text-sm font-medium text-gray-900">{quest.type}</span>
            </div>
          )}
          
          {quest.rewordreqmoney && quest.rewordreqmoney > 0 && (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-yellow-500" />
                <span className="text-sm text-gray-500">Reward</span>
              </div>
              <span className="text-sm font-medium text-yellow-600">
                {formatPrice(quest.rewordreqmoney)}
              </span>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 pt-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">GM Commands</div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.quest add ${quest.entry}`, `addquest-${quest.entry}`);
              }}
              className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${copiedItem === `addquest-${quest.entry}` ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              title="Copy 'add quest' command"
            >
              {copiedItem === `addquest-${quest.entry}` ? <Check className="h-3 w-3 mr-1" /> : <Plus className="h-3 w-3 mr-1" />}
              Add Quest
            </button>
            
            <button
              onClick={(e) => {
                e.preventDefault();
                copyToClipboard(`.quest complete ${quest.entry}`, `complete-${quest.entry}`);
              }}
              className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${copiedItem === `complete-${quest.entry}` ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}
              title="Copy 'complete quest' command"
            >
              {copiedItem === `complete-${quest.entry}` ? <Check className="h-3 w-3 mr-1" /> : <Star className="h-3 w-3 mr-1" />}
              Complete
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNPCCard = (npc: NPC) => (
    <div key={npc.entry} className="group relative bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 overflow-hidden border-l-4 border-green-400">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-4 w-4 flex-shrink-0 text-gray-400" />
            <h3 className="font-bold text-lg truncate text-green-700">
              {npc.name}
            </h3>
          </div>
          {npc.subname && (
            <p className="text-sm text-gray-600 italic mb-1">&lt;{npc.subname}&gt;</p>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge badge-secondary text-xs">
              #{npc.entry}
            </span>
            <span className="badge badge-success text-xs">
              Level {npc.minlevel}{npc.maxlevel !== npc.minlevel ? `-${npc.maxlevel}` : ''}
            </span>
            {npc.faction && (
              <span className="badge badge-primary text-xs">
                Faction {npc.faction}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.preventDefault();
              copyToClipboard(`.npc add ${npc.entry}`, `npc-${npc.entry}`);
            }}
            className={`btn btn-xs ${copiedItem === `npc-${npc.entry}` ? 'btn-success' : 'btn-primary'}`}
            title="Copy spawn NPC command"
          >
            {copiedItem === `npc-${npc.entry}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
          <Link href={`/browse/npcs/${npc.entry}`} className="btn btn-xs btn-secondary" title="View details">
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs mb-3">
        <div className="flex items-center gap-1">
          <Star className="h-3 w-3 text-gray-400" />
          <span className="text-gray-500">Level:</span>
          <span className="font-medium text-green-600">
            {npc.minlevel}{npc.maxlevel !== npc.minlevel ? `-${npc.maxlevel}` : ''}
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          <Shield className="h-3 w-3 text-gray-400" />
          <span className="text-gray-500">Faction:</span>
          <span className="font-medium text-blue-600">{npc.faction}</span>
        </div>
        
        {npc.npcflag && npc.npcflag > 0 && (
          <div className="flex items-center gap-1">
            <Zap className="h-3 w-3 text-gray-400" />
            <span className="text-gray-500">NPC Flags:</span>
            <span className="font-medium">{npc.npcflag}</span>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 pt-2 space-y-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="text-xs text-gray-500 mb-1 font-medium">GM Commands:</div>
        <div className="flex gap-1 flex-wrap">
          <button
            onClick={(e) => {
              e.preventDefault();
              copyToClipboard(`.npc add ${npc.entry}`, `spawn-${npc.entry}`);
            }}
            className={`btn btn-xs ${copiedItem === `spawn-${npc.entry}` ? 'btn-success' : 'btn-secondary'}`}
            title="Copy 'spawn NPC' command"
          >
            {copiedItem === `spawn-${npc.entry}` ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            Spawn
          </button>
          
          <button
            onClick={(e) => {
              e.preventDefault();
              copyToClipboard(`.npc info ${npc.entry}`, `info-${npc.entry}`);
            }}
            className={`btn btn-xs ${copiedItem === `info-${npc.entry}` ? 'btn-success' : 'btn-warning'}`}
            title="Copy 'NPC info' command"
          >
            {copiedItem === `info-${npc.entry}` ? <Check className="h-3 w-3" /> : <Terminal className="h-3 w-3" />}
            Info
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">Database Browser</h1>
        <p className="text-lg text-gray-600 leading-relaxed max-w-3xl mx-auto">
          Browse, search, and manage your World of Warcraft server database with powerful GM integration tools
        </p>
      </div>

      <div className="flex justify-center">
        <div className="bg-white border border-gray-200 p-1 rounded-lg shadow-sm">
          <div className="flex space-x-1">
            <button
              onClick={() => setContentType('items')}
              className={`flex items-center px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                contentType === 'items'
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Package className="h-5 w-5 mr-2" />
              Items
              {contentType === 'items' && totalCount > 0 && (
                <span className="ml-2 px-2 py-1 text-xs bg-white/20 rounded-full">
                  {totalCount.toLocaleString()}
                </span>
              )}
            </button>
            <button
              onClick={() => setContentType('quests')}
              className={`flex items-center px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                contentType === 'quests'
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <MapPin className="h-5 w-5 mr-2" />
              Quests
              {contentType === 'quests' && totalCount > 0 && (
                <span className="ml-2 px-2 py-1 text-xs bg-white/20 rounded-full">
                  {totalCount.toLocaleString()}
                </span>
              )}
            </button>
            <button
              onClick={() => setContentType('npcs')}
              className={`flex items-center px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                contentType === 'npcs'
                  ? 'bg-green-500 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Users className="h-5 w-5 mr-2" />
              NPCs
              {contentType === 'npcs' && totalCount > 0 && (
                <span className="ml-2 px-2 py-1 text-xs bg-white/20 rounded-full">
                  {totalCount.toLocaleString()}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>



      {/* Search & Pagination Section */}
      <div className="card content-padding">
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-1 relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search {contentType.charAt(0).toUpperCase() + contentType.slice(1)}
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder={`Search for ${contentType} by name, ID, or try keywords like 'sword', 'rare', 'vendor'...`}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowSuggestions(false); // Disable AI suggestions for now
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                onFocus={() => setShowSuggestions(false)} // Disable AI suggestions for now
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="input w-full px-4 py-3 text-lg"
              />

              {/* AI Suggestions Dropdown */}
              {showSuggestions && aiSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[1000] max-h-80 overflow-y-auto">
                  <div className="p-3 border-b border-gray-100 bg-gray-50">
                    <div className="flex items-center text-sm text-gray-600">
                      <Sparkles className="h-4 w-4 mr-2 text-blue-500" />
                      AI-Powered Suggestions
                    </div>
                  </div>
                  <div className="py-2">
                    {aiSuggestions.map((suggestion, index) => (
                      <button
                        key={`${suggestion.type}-${suggestion.entry}`}
                        onMouseDown={() => selectSuggestion(suggestion)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-50 last:border-b-0"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              {suggestion.type === 'items' && <Package className="h-4 w-4 text-blue-500" />}
                              {suggestion.type === 'quests' && <MapPin className="h-4 w-4 text-amber-500" />}
                              {suggestion.type === 'npcs' && <Users className="h-4 w-4 text-green-500" />}
                              <span className="font-medium text-gray-900">{suggestion.name}</span>
                              {suggestion.quality !== undefined && suggestion.quality >= 3 && (
                                <span className={`px-2 py-1 text-xs rounded-full ${
                                  suggestion.quality === 3 ? 'bg-blue-100 text-blue-700' :
                                  suggestion.quality === 4 ? 'bg-purple-100 text-purple-700' :
                                  suggestion.quality === 5 ? 'bg-orange-100 text-orange-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {suggestion.quality === 3 ? 'Rare' :
                                   suggestion.quality === 4 ? 'Epic' :
                                   suggestion.quality === 5 ? 'Legendary' : `Q${suggestion.quality}`}
                                </span>
                              )}
                            </div>
                            {suggestion.description && (
                              <p className="text-sm text-gray-600 truncate">{suggestion.description}</p>
                            )}
                            <div className="text-xs text-gray-500 mt-1">
                              #{suggestion.entry}
                              {suggestion.level && ` • Level ${suggestion.level}`}
                              <span className="ml-2 capitalize">{suggestion.type}</span>
                            </div>
                          </div>
                          <div className="ml-3">
                            <ExternalLink className="h-4 w-4 text-gray-400" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            <button
              onClick={() => alert('AI search is temporarily unavailable')}
              disabled={true}
              className="btn btn-secondary px-6 py-3 opacity-50"
              title="AI search not available yet"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI (Coming Soon)
            </button>
            <button
              onClick={handleSearch}
              disabled={loading}
              className={`btn btn-primary px-8 py-3 ${loading ? 'opacity-50' : ''}`}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Searching...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </>
              )}
            </button>
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setShowSuggestions(false);
                  setPage(1);
                  fetchData();
                }}
                className="btn btn-muted text-sm"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filters - Discreet Multi-Select */}
          <div className="border-t border-gray-100 pt-4">
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer text-sm text-gray-600 hover:text-gray-900 transition-colors">
                <span className="flex items-center">
                  <Filter className="h-4 w-4 mr-1" />
                  Category Filters
                  {selectedCategories.length > 1 && (
                    <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                      {selectedCategories.length - (selectedCategories.includes('all') ? 1 : 0)} selected
                    </span>
                  )}
                </span>
                <ChevronDown className="h-4 w-4 group-open:rotate-180 transition-transform" />
              </summary>
              <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
                {contentType === 'items' && Object.entries(itemCategories).map(([key, label]) => (
                  <label key={key} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(key)}
                      onChange={(e) => {
                        const newCategories = e.target.checked
                          ? [...selectedCategories.filter(c => c !== 'all'), key]
                          : selectedCategories.filter(c => c !== key);
                        
                        if (newCategories.length === 0 || (key === 'all' && e.target.checked)) {
                          setSelectedCategories(['all']);
                        } else {
                          setSelectedCategories(newCategories.filter(c => c !== 'all'));
                        }
                        setPage(1);
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 truncate">{label}</span>
                  </label>
                ))}
                {contentType === 'quests' && Object.entries(questCategories).map(([key, label]) => (
                  <label key={key} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(key)}
                      onChange={(e) => {
                        const newCategories = e.target.checked
                          ? [...selectedCategories.filter(c => c !== 'all'), key]
                          : selectedCategories.filter(c => c !== key);
                        
                        if (newCategories.length === 0 || (key === 'all' && e.target.checked)) {
                          setSelectedCategories(['all']);
                        } else {
                          setSelectedCategories(newCategories.filter(c => c !== 'all'));
                        }
                        setPage(1);
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 truncate">{label}</span>
                  </label>
                ))}
                {contentType === 'npcs' && Object.entries(npcCategories).map(([key, label]) => (
                  <label key={key} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(key)}
                      onChange={(e) => {
                        const newCategories = e.target.checked
                          ? [...selectedCategories.filter(c => c !== 'all'), key]
                          : selectedCategories.filter(c => c !== key);
                        
                        if (newCategories.length === 0 || (key === 'all' && e.target.checked)) {
                          setSelectedCategories(['all']);
                        } else {
                          setSelectedCategories(newCategories.filter(c => c !== 'all'));
                        }
                        setPage(1);
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 truncate">{label}</span>
                  </label>
                ))}
              </div>
            </details>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col items-end gap-2">
              <div className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="btn btn-secondary btn-sm"
                  title="First page"
                >
                  ⟪
                </button>
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="btn btn-secondary btn-sm"
                  title="Previous page"
                >
                  ⟨
                </button>
                
                {/* Page numbers */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(totalPages - 2, page - 1)) + i;
                    if (pageNum <= totalPages) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setPage(pageNum)}
                          className={`btn btn-sm ${
                            pageNum === page ? 'btn-primary' : 'btn-secondary'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>
                
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="btn btn-secondary btn-sm"
                  title="Next page"
                >
                  ⟩
                </button>
                <button
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  className="btn btn-secondary btn-sm"
                  title="Last page"
                >
                  ⟫
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Search Stats */}
        {!loading && data.length > 0 && (
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Showing {data.length} of {totalCount.toLocaleString()} {contentType} {searchTerm && `matching "${searchTerm}"`}
            </span>
            <span>
              Page {page} of {totalPages}
            </span>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-16">
          <div className="loading-shimmer h-16 w-16 rounded-full mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Loading {contentType}...
          </h3>
          <p className="text-gray-500">
            Searching the database for your content
          </p>
        </div>
      ) : (
        <>
          {data.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {data.map((item) => {
                  if (contentType === 'items') return renderItemCard(item);
                  if (contentType === 'quests') return renderQuestCard(item);
                  if (contentType === 'npcs') return renderNPCCard(item);
                  return null;
                })}
              </div>


            </>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                {contentType === 'items' && <Package className="h-12 w-12 text-gray-400" />}
                {contentType === 'quests' && <MapPin className="h-12 w-12 text-gray-400" />}
                {contentType === 'npcs' && <Users className="h-12 w-12 text-gray-400" />}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No {contentType} found
              </h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                {searchTerm 
                  ? `We couldn't find any ${contentType} matching "${searchTerm}". Try adjusting your search terms.`
                  : `No ${contentType} available in the database.`
                }
              </p>
              {searchTerm && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setPage(1);
                    fetchData();
                  }}
                  className="btn btn-primary"
                >
                  Clear Search
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* Copied Feedback */}
      {copiedItem && (
        <div className="fixed bottom-4 right-4 z-50">
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg shadow-lg">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4" />
              <span className="text-sm font-medium">Command copied to clipboard!</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}