'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Users, ArrowLeft, Copy, Check, Star, Shield, Zap, User,
  Plus, ExternalLink, Info, Terminal, Heart, Swords, Crown
} from 'lucide-react';
import Link from 'next/link';

interface NPCDetail {
  entry: number;
  name: string;
  subname?: string;
  gossip_menu_id?: number;
  minlevel: number;
  maxlevel: number;
  minhealth?: number;
  maxhealth?: number;
  minmana?: number;
  maxmana?: number;
  armor?: number;
  faction: number;
  npcflag: number;
  speed_walk?: number;
  speed_run?: number;
  scale?: number;
  rank?: number;
  dmgschool?: number;
  BaseAttackTime?: number;
  RangeAttackTime?: number;
  BaseVariance?: number;
  RangeVariance?: number;
  unit_class?: number;
  unit_flags?: number;
  unit_flags2?: number;
  dynamicflags?: number;
  family?: number;
  trainer_type?: number;
  trainer_spell?: number;
  trainer_class?: number;
  trainer_race?: number;
  type?: number;
  type_flags?: number;
  lootid?: number;
  pickpocketloot?: number;
  skinloot?: number;
  PetSpellDataId?: number;
  VehicleId?: number;
  mingold?: number;
  maxgold?: number;
  AIName?: string;
  MovementType?: number;
  InhabitType?: number;
  HoverHeight?: number;
  HealthModifier?: number;
  ManaModifier?: number;
  ArmorModifier?: number;
  DamageModifier?: number;
  ExperienceModifier?: number;
  RacialLeader?: number;
  mechanic_immune_mask?: number;
  flags_extra?: number;
}

const npcTypeNames: { [key: number]: string } = {
  0: 'None', 1: 'Beast', 2: 'Dragonkin', 3: 'Demon', 4: 'Elemental',
  5: 'Giant', 6: 'Undead', 7: 'Humanoid', 8: 'Critter', 9: 'Mechanical',
  10: 'Not specified', 11: 'Totem', 12: 'Non-combat Pet', 13: 'Gas Cloud',
};

const npcRankNames: { [key: number]: string } = {
  0: 'Normal', 1: 'Elite', 2: 'Rare Elite', 3: 'Boss', 4: 'Rare',
};

const unitClassNames: { [key: number]: string } = {
  0: 'None', 1: 'Warrior', 2: 'Paladin', 3: 'Rogue', 4: 'Mage',
};

const damageSchoolNames: { [key: number]: string } = {
  0: 'Physical', 1: 'Holy', 2: 'Fire', 3: 'Nature', 4: 'Frost', 5: 'Shadow', 6: 'Arcane',
};

export default function NPCDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [npc, setNpc] = useState<NPCDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      fetchNPCDetail(params.id as string);
    }
  }, [params.id]);

  const fetchNPCDetail = async (id: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/browse/npcs/${id}`);
      if (response.ok) {
        const result = await response.json();
        setNpc(result);
      } else {
        console.error('NPC not found');
      }
    } catch (error) {
      console.error('Error fetching NPC detail:', error);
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

  const getNPCFlags = (npcflag: number) => {
    const flags = [];
    if (npcflag & 1) flags.push('Gossip');
    if (npcflag & 2) flags.push('Quest Giver');
    if (npcflag & 4) flags.push('Trainer');
    if (npcflag & 8) flags.push('Class Trainer');
    if (npcflag & 16) flags.push('Profession Trainer');
    if (npcflag & 128) flags.push('Vendor');
    if (npcflag & 4096) flags.push('Repair');
    if (npcflag & 8192) flags.push('Flight Master');
    if (npcflag & 16384) flags.push('Spirit Healer');
    if (npcflag & 32768) flags.push('Spirit Guide');
    if (npcflag & 65536) flags.push('Innkeeper');
    if (npcflag & 131072) flags.push('Banker');
    if (npcflag & 262144) flags.push('Petitioner');
    if (npcflag & 524288) flags.push('Tabard Designer');
    if (npcflag & 1048576) flags.push('Battlemaster');
    if (npcflag & 2097152) flags.push('Auctioneer');
    if (npcflag & 4194304) flags.push('Stable Master');
    if (npcflag & 8388608) flags.push('Guild Banker');
    if (npcflag & 16777216) flags.push('Spellclick');
    if (npcflag & 134217728) flags.push('Mailbox');
    return flags;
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

  if (!npc) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
        </div>
        <div className="text-center py-16">
          <Users className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">NPC Not Found</h3>
          <p className="text-gray-500">The requested NPC could not be found in the database.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">NPC Details</h1>
            <p className="text-gray-600">View detailed information about this NPC</p>
          </div>
        </div>
        <Link href="/browse" className="btn btn-primary">
          <ExternalLink className="h-4 w-4 mr-2" />
          Browse More
        </Link>
      </div>

      <div className="card border-l-4 border-green-400">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Users className="h-6 w-6 text-green-600" />
                <h2 className="text-2xl font-bold text-green-700">
                  {npc.name}
                </h2>
              </div>
              {npc.subname && (
                <p className="text-lg text-gray-600 italic mb-2">&lt;{npc.subname}&gt;</p>
              )}
              <div className="flex items-center gap-3 flex-wrap">
                <span className="badge badge-secondary">#{npc.entry}</span>
                <span className="badge badge-success">
                  Level {npc.minlevel}{npc.maxlevel !== npc.minlevel ? `-${npc.maxlevel}` : ''}
                </span>
                <span className="badge badge-primary">Faction {npc.faction}</span>
                {npc.rank !== undefined && npc.rank > 0 && (
                  <span className="badge badge-warning">
                    {npcRankNames[npc.rank] || `Rank ${npc.rank}`}
                  </span>
                )}
                {npc.type !== undefined && (
                  <span className="badge badge-secondary">
                    {npcTypeNames[npc.type] || `Type ${npc.type}`}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => copyToClipboard(`.npc add ${npc.entry}`, 'spawn')}
                className={`btn ${copiedItem === 'spawn' ? 'btn-success' : 'btn-primary'}`}
                title="Copy spawn NPC command"
              >
                {copiedItem === 'spawn' ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                Copy Spawn
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Info className="h-5 w-5 mr-2" />
                Basic Information
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Level Range:</span>
                  <span className="font-medium">{npc.minlevel} - {npc.maxlevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Faction:</span>
                  <span className="font-medium">{npc.faction}</span>
                </div>
                {npc.rank !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rank:</span>
                    <span className="font-medium">{npcRankNames[npc.rank] || npc.rank}</span>
                  </div>
                )}
                {npc.type !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Creature Type:</span>
                    <span className="font-medium">{npcTypeNames[npc.type] || `Type ${npc.type}`}</span>
                  </div>
                )}
                {npc.unit_class !== undefined && npc.unit_class > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Unit Class:</span>
                    <span className="font-medium">{unitClassNames[npc.unit_class] || `Class ${npc.unit_class}`}</span>
                  </div>
                )}
                {npc.family !== undefined && npc.family > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Family:</span>
                    <span className="font-medium">{npc.family}</span>
                  </div>
                )}
                {npc.scale && npc.scale !== 1 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Scale:</span>
                    <span className="font-medium">{npc.scale}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Swords className="h-5 w-5 mr-2" />
                Combat Information
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 flex items-center">
                    <Heart className="h-3 w-3 mr-1 text-red-500" />
                    Health:
                  </span>
                  <span className="font-medium text-red-600">
                    {npc.minhealth ? `${npc.minhealth?.toLocaleString()}` : '?'} - {npc.maxhealth ? `${npc.maxhealth?.toLocaleString()}` : '?'}
                  </span>
                </div>

                {npc.minmana && npc.maxmana && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 flex items-center">
                      <Zap className="h-3 w-3 mr-1 text-blue-500" />
                      Mana:
                    </span>
                    <span className="font-medium text-blue-600">
                      {npc.minmana.toLocaleString()} - {npc.maxmana.toLocaleString()}
                    </span>
                  </div>
                )}

                {npc.armor && npc.armor > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 flex items-center">
                      <Shield className="h-3 w-3 mr-1 text-gray-500" />
                      Armor:
                    </span>
                    <span className="font-medium">{npc.armor.toLocaleString()}</span>
                  </div>
                )}

                {npc.BaseAttackTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Base Attack Time:</span>
                    <span className="font-medium">{npc.BaseAttackTime}ms</span>
                  </div>
                )}

                {npc.dmgschool !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Damage School:</span>
                    <span className="font-medium">{damageSchoolNames[npc.dmgschool] || `School ${npc.dmgschool}`}</span>
                  </div>
                )}

                {npc.speed_walk && npc.speed_run && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Speed (Walk/Run):</span>
                    <span className="font-medium">{npc.speed_walk} / {npc.speed_run}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {npc.npcflag && npc.npcflag > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Star className="h-5 w-5 mr-2" />
                NPC Functions
              </h3>
              <div className="flex flex-wrap gap-2">
                {getNPCFlags(npc.npcflag).map((flag, index) => (
                  <span key={index} className="badge badge-primary text-sm">
                    {flag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(npc.mingold || npc.maxgold || npc.lootid || npc.pickpocketloot || npc.skinloot) && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Crown className="h-5 w-5 mr-2 text-yellow-500" />
                Loot Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(npc.mingold || npc.maxgold) && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Gold Drop:</span>
                    <span className="font-medium text-yellow-600">
                      {formatPrice(npc.mingold || 0)} - {formatPrice(npc.maxgold || 0)}
                    </span>
                  </div>
                )}
                {npc.lootid && npc.lootid > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Loot Table ID:</span>
                    <span className="font-medium">{npc.lootid}</span>
                  </div>
                )}
                {npc.pickpocketloot && npc.pickpocketloot > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pickpocket Loot:</span>
                    <span className="font-medium">{npc.pickpocketloot}</span>
                  </div>
                )}
                {npc.skinloot && npc.skinloot > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Skinning Loot:</span>
                    <span className="font-medium">{npc.skinloot}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {(npc.trainer_type || npc.trainer_spell || npc.trainer_class || npc.trainer_race) && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <User className="h-5 w-5 mr-2" />
                Trainer Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {npc.trainer_type && npc.trainer_type > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Trainer Type:</span>
                    <span className="font-medium">{npc.trainer_type}</span>
                  </div>
                )}
                {npc.trainer_spell && npc.trainer_spell > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Trainer Spell:</span>
                    <span className="font-medium">{npc.trainer_spell}</span>
                  </div>
                )}
                {npc.trainer_class && npc.trainer_class > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Required Class:</span>
                    <span className="font-medium">{npc.trainer_class}</span>
                  </div>
                )}
                {npc.trainer_race && npc.trainer_race > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Required Race:</span>
                    <span className="font-medium">{npc.trainer_race}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">GM Commands</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                onClick={() => copyToClipboard(`.npc add ${npc.entry}`, 'add')}
                className={`btn ${copiedItem === 'add' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'add' ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Spawn NPC
              </button>
              <button
                onClick={() => copyToClipboard(`.npc info ${npc.entry}`, 'info')}
                className={`btn ${copiedItem === 'info' ? 'btn-success' : 'btn-warning'} text-left justify-start`}
              >
                {copiedItem === 'info' ? <Check className="h-4 w-4 mr-2" /> : <Terminal className="h-4 w-4 mr-2" />}
                Get Info
              </button>
              <button
                onClick={() => copyToClipboard(`.lookup creature ${npc.name}`, 'lookup')}
                className={`btn ${copiedItem === 'lookup' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'lookup' ? <Check className="h-4 w-4 mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}
                Lookup NPC
              </button>
            </div>
          </div>
        </div>
      </div>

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
