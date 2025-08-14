'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Package, ArrowLeft, Copy, Check, Star, Crown, Sword, Shield,
  Plus, ExternalLink, Info, Zap, Users, MapPin
} from 'lucide-react';
import Link from 'next/link';

interface ItemDetail {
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
  displayid?: number;
  bonding?: number;
  material?: number;
  stackable?: number;
  maxcount?: number;
  maxdurability?: number;
  armor?: number;
  block?: number;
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
  dmg_min1?: number;
  dmg_max1?: number;
  dmg_type1?: number;
  delay?: number;
  spellid_1?: number;
  spelltrigger_1?: number;
  spellcharges_1?: number;
  spellcooldown_1?: number;
  spellcategory_1?: number;
  spellcategorycooldown_1?: number;
}

const qualityColors: { [key: number]: string } = {
  0: 'text-gray-500 border-gray-300 bg-gray-50', // Poor (Gray)
  1: 'text-gray-900 border-gray-400 bg-white', // Common (White)
  2: 'text-green-600 border-green-400 bg-green-50', // Uncommon (Green)
  3: 'text-blue-600 border-blue-400 bg-blue-50', // Rare (Blue)
  4: 'text-purple-600 border-purple-400 bg-purple-50', // Epic (Purple)
  5: 'text-orange-600 border-orange-400 bg-orange-50', // Legendary (Orange)
  6: 'text-red-600 border-red-400 bg-red-50', // Artifact (Red)
};

const qualityNames: { [key: number]: string } = {
  0: 'Poor', 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary', 6: 'Artifact',
};

const itemClassNames: { [key: number]: string } = {
  0: 'Consumable', 1: 'Container', 2: 'Weapon', 4: 'Armor', 5: 'Reagent',
  6: 'Projectile', 7: 'Trade Goods', 9: 'Recipe', 11: 'Quiver', 12: 'Quest',
  13: 'Key', 15: 'Miscellaneous',
};

const inventoryTypeNames: { [key: number]: string } = {
  0: 'Non-equipable', 1: 'Head', 2: 'Neck', 3: 'Shoulder', 4: 'Body', 5: 'Chest',
  6: 'Waist', 7: 'Legs', 8: 'Feet', 9: 'Wrists', 10: 'Hands', 11: 'Finger',
  12: 'Trinket', 13: 'One-Hand', 14: 'Shield', 15: 'Ranged', 16: 'Back',
  17: 'Two-Hand', 18: 'Bag', 19: 'Tabard', 20: 'Robe', 21: 'Main Hand',
  22: 'Off Hand', 23: 'Holdable', 24: 'Ammo', 25: 'Thrown', 26: 'Ranged (Right)',
};

const statTypeNames: { [key: number]: string } = {
  0: 'Mana', 1: 'Health', 3: 'Agility', 4: 'Strength', 5: 'Intellect',
  6: 'Spirit', 7: 'Stamina', 12: 'Defense Rating', 13: 'Dodge Rating',
  14: 'Parry Rating', 15: 'Block Rating', 16: 'Hit Melee Rating',
  17: 'Hit Ranged Rating', 18: 'Hit Spell Rating', 19: 'Crit Melee Rating',
  20: 'Crit Ranged Rating', 21: 'Crit Spell Rating', 22: 'Hit Taken Melee Rating',
  23: 'Hit Taken Ranged Rating', 24: 'Hit Taken Spell Rating', 25: 'Crit Taken Melee Rating',
  26: 'Crit Taken Ranged Rating', 27: 'Crit Taken Spell Rating', 28: 'Haste Melee Rating',
  29: 'Haste Ranged Rating', 30: 'Haste Spell Rating', 31: 'Hit Rating',
  32: 'Crit Rating', 33: 'Hit Taken Rating', 34: 'Crit Taken Rating',
  35: 'Resilience Rating', 36: 'Haste Rating',
};

const damageTypeNames: { [key: number]: string } = {
  0: 'Physical', 1: 'Holy', 2: 'Fire', 3: 'Nature', 4: 'Frost', 5: 'Shadow', 6: 'Arcane',
};

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      fetchItemDetail(params.id as string);
    }
  }, [params.id]);

  const fetchItemDetail = async (id: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/browse/items/${id}`);
      if (response.ok) {
        const result = await response.json();
        setItem(result);
      } else {
        console.error('Item not found');
      }
    } catch (error) {
      console.error('Error fetching item detail:', error);
    } finally {
      setLoading(false);
    }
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

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          <div className="loading-shimmer h-8 w-48 rounded"></div>
        </div>
        <div className="card content-padding">
          <div className="loading-shimmer h-64 w-full rounded"></div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
        </div>
        <div className="text-center py-16">
          <Package className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Item Not Found</h3>
          <p className="text-gray-500">The requested item could not be found in the database.</p>
        </div>
      </div>
    );
  }

  const renderStats = () => {
    const stats = [];
    for (let i = 1; i <= 5; i++) {
      const statType = item[`stat_type${i}` as keyof ItemDetail] as number;
      const statValue = item[`stat_value${i}` as keyof ItemDetail] as number;
      if (statType && statValue) {
        stats.push(
          <div key={i} className="flex justify-between">
            <span className="text-gray-600">{statTypeNames[statType] || `Stat ${statType}`}:</span>
            <span className="font-medium text-green-600">+{statValue}</span>
          </div>
        );
      }
    }
    return stats;
  };

  const qualityStyle = qualityColors[item.quality] || qualityColors[1];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Item Details</h1>
            <p className="text-gray-600">View detailed information about this item</p>
          </div>
        </div>
        <Link href="/browse" className="btn btn-primary">
          <ExternalLink className="h-4 w-4 mr-2" />
          Browse More
        </Link>
      </div>

      {/* Item Card */}
      <div className={`card border-l-4 ${qualityStyle}`}>
        <div className="p-8">
          {/* Item Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Package className="h-6 w-6 text-gray-500" />
                <h2 className={`text-2xl font-bold ${qualityStyle.split(' ')[0]}`}>
                  {item.name}
                </h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="badge badge-secondary">#{item.entry}</span>
                <span className={`badge ${item.quality >= 2 ? 'badge-primary' : 'badge-secondary'}`}>
                  {qualityNames[item.quality] || 'Unknown Quality'}
                </span>
                {item.itemlevel && (
                  <span className="badge badge-warning">iLvl {item.itemlevel}</span>
                )}
                {item.requiredlevel && (
                  <span className="badge badge-success">Req Level {item.requiredlevel}</span>
                )}
              </div>
            </div>
            
            {/* Quick Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => copyToClipboard(`.additem ${item.entry}`, 'additem')}
                className={`btn ${copiedItem === 'additem' ? 'btn-success' : 'btn-primary'}`}
                title="Copy add item command"
              >
                {copiedItem === 'additem' ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                Copy Command
              </button>
            </div>
          </div>

          {/* Description */}
          {item.description && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-700 italic">{item.description}</p>
            </div>
          )}

          {/* Item Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Info className="h-5 w-5 mr-2" />
                Basic Information
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Item Class:</span>
                  <span className="font-medium">{itemClassNames[item.class] || `Class ${item.class}`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sub Class:</span>
                  <span className="font-medium">{item.subclass}</span>
                </div>
                {item.inventorytype !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Equipment Slot:</span>
                    <span className="font-medium">{inventoryTypeNames[item.inventorytype] || `Slot ${item.inventorytype}`}</span>
                  </div>
                )}
                {item.material !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Material:</span>
                    <span className="font-medium">{item.material}</span>
                  </div>
                )}
                {item.stackable && item.stackable > 1 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stack Size:</span>
                    <span className="font-medium">{item.stackable}</span>
                  </div>
                )}
                {item.maxcount && item.maxcount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Max Count:</span>
                    <span className="font-medium">{item.maxcount}</span>
                  </div>
                )}
                {item.bonding !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Binding:</span>
                    <span className="font-medium">
                      {item.bonding === 0 ? 'None' : 
                       item.bonding === 1 ? 'Bind on Pickup' :
                       item.bonding === 2 ? 'Bind on Equip' :
                       item.bonding === 3 ? 'Bind on Use' :
                       item.bonding === 4 ? 'Quest Item' : `Type ${item.bonding}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Combat Stats */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Sword className="h-5 w-5 mr-2" />
                Combat Information
              </h3>
              <div className="space-y-3">
                {/* Damage */}
                {item.dmg_min1 && item.dmg_max1 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Damage:</span>
                    <span className="font-medium text-red-600">
                      {item.dmg_min1} - {item.dmg_max1} {item.dmg_type1 !== undefined ? `(${damageTypeNames[item.dmg_type1] || 'Unknown'})` : ''}
                    </span>
                  </div>
                )}
                
                {/* Attack Speed */}
                {item.delay && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Speed:</span>
                    <span className="font-medium">{(item.delay / 1000).toFixed(2)}s</span>
                  </div>
                )}

                {/* DPS Calculation */}
                {item.dmg_min1 && item.dmg_max1 && item.delay && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">DPS:</span>
                    <span className="font-medium text-orange-600">
                      {(((item.dmg_min1 + item.dmg_max1) / 2) / (item.delay / 1000)).toFixed(1)}
                    </span>
                  </div>
                )}

                {/* Armor */}
                {item.armor && item.armor > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Armor:</span>
                    <span className="font-medium text-blue-600">{item.armor}</span>
                  </div>
                )}

                {/* Block */}
                {item.block && item.block > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Block:</span>
                    <span className="font-medium text-purple-600">{item.block}</span>
                  </div>
                )}

                {/* Durability */}
                {item.maxdurability && item.maxdurability > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Durability:</span>
                    <span className="font-medium">{item.maxdurability}</span>
                  </div>
                )}

                {/* Stats */}
                {renderStats().length > 0 && (
                  <>
                    <div className="border-t pt-3 mt-3">
                      <div className="font-medium text-gray-900 mb-2">Stat Bonuses:</div>
                      {renderStats()}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Value Information */}
          {(item.buyprice || item.sellprice) && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Crown className="h-5 w-5 mr-2 text-yellow-500" />
                Value Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {item.buyprice && item.buyprice > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Buy Price:</span>
                    <span className="font-medium text-yellow-600">{formatPrice(item.buyprice)}</span>
                  </div>
                )}
                {item.sellprice && item.sellprice > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Sell Price:</span>
                    <span className="font-medium text-yellow-600">{formatPrice(item.sellprice)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GM Commands */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">GM Commands</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                onClick={() => copyToClipboard(`.additem ${item.entry} 1`, 'add1')}
                className={`btn ${copiedItem === 'add1' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'add1' ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Add 1 Item
              </button>
              <button
                onClick={() => copyToClipboard(`.additem ${item.entry} 5`, 'add5')}
                className={`btn ${copiedItem === 'add5' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'add5' ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Add 5 Items
              </button>
              <button
                onClick={() => copyToClipboard(`.lookup item ${item.name}`, 'lookup')}
                className={`btn ${copiedItem === 'lookup' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'lookup' ? <Check className="h-4 w-4 mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}
                Lookup Item
              </button>
            </div>
          </div>
        </div>
      </div>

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