'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  MapPin, ArrowLeft, Copy, Check, Star, Crown, Gift, Users,
  Plus, ExternalLink, Info, Zap, Link as LinkIcon, AlertCircle
} from 'lucide-react';
import Link from 'next/link';

interface QuestDetail {
  entry: number;
  title: string;
  details?: string;
  objectives?: string;
  offerrewardtext?: string;
  requestitemstext?: string;
  endtext?: string;
  questlevel: number;
  minlevel: number;
  maxlevel?: number;
  questflags: number;
  type?: number;
  suggestedplayers?: number;
  limittime?: number;
  rewardreqmoney?: number;
  rewardmoney?: number;
  rewarditem1?: number;
  rewarditem2?: number;
  rewarditem3?: number;
  rewarditem4?: number;
  rewardamount1?: number;
  rewardamount2?: number;
  rewardamount3?: number;
  rewardamount4?: number;
  rewardchoiceitem1?: number;
  rewardchoiceitem2?: number;
  rewardchoiceitem3?: number;
  rewardchoiceitem4?: number;
  rewardchoiceamount1?: number;
  rewardchoiceamount2?: number;
  rewardchoiceamount3?: number;
  rewardchoiceamount4?: number;
  rewardxp?: number;
  nextquestinchain?: number;
  prevquestinchain?: number;
  exclusivegroup?: number;
  nextquestinchain_title?: string;
  prevquestinchain_title?: string;
}

const questTypeNames: { [key: number]: string } = {
  0: 'Normal',
  1: 'Group',
  21: 'Life',
  41: 'PvP',
  62: 'Raid',
  81: 'Dungeon',
  85: 'World Event',
  88: 'Legendary',
  102: 'Escort',
};

export default function QuestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [quest, setQuest] = useState<QuestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      fetchQuestDetail(params.id as string);
    }
  }, [params.id]);

  const fetchQuestDetail = async (id: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/browse/quests/${id}`);
      if (response.ok) {
        const result = await response.json();
        setQuest(result);
      } else {
        console.error('Quest not found');
      }
    } catch (error) {
      console.error('Error fetching quest detail:', error);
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

  const formatTime = (seconds: number) => {
    if (!seconds) return '';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    let result = '';
    if (hours > 0) result += `${hours}h `;
    if (minutes > 0) result += `${minutes}m `;
    if (secs > 0 || result === '') result += `${secs}s`;
    
    return result.trim();
  };

  const renderRewardItems = (type: 'reward' | 'choice') => {
    const items = [];
    for (let i = 1; i <= 4; i++) {
      const itemId = quest?.[`${type}${type === 'choice' ? 'choice' : ''}item${i}` as keyof QuestDetail] as number;
      const amount = quest?.[`${type}${type === 'choice' ? 'choice' : ''}amount${i}` as keyof QuestDetail] as number;
      
      if (itemId && itemId > 0) {
        items.push(
          <div key={i} className="flex items-center justify-between bg-gray-50 p-2 rounded">
            <span>Item #{itemId}</span>
            <span className="text-sm text-gray-600">x{amount || 1}</span>
          </div>
        );
      }
    }
    return items;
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

  if (!quest) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
        </div>
        <div className="text-center py-16">
          <MapPin className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Quest Not Found</h3>
          <p className="text-gray-500">The requested quest could not be found in the database.</p>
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
            <h1 className="text-3xl font-bold text-gray-900">Quest Details</h1>
            <p className="text-gray-600">View detailed information about this quest</p>
          </div>
        </div>
        <Link href="/browse" className="btn btn-primary">
          <ExternalLink className="h-4 w-4 mr-2" />
          Browse More
        </Link>
      </div>

      <div className="card border-l-4 border-amber-400">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <MapPin className="h-6 w-6 text-amber-600" />
                <h2 className="text-2xl font-bold text-amber-700">
                  {quest.title}
                </h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="badge badge-secondary">#{quest.entry}</span>
                <span className="badge badge-warning">Level {quest.questlevel}</span>
                <span className="badge badge-primary">Min Level {quest.minlevel}</span>
                {quest.type !== undefined && (
                  <span className="badge badge-success">
                    {questTypeNames[quest.type] || `Type ${quest.type}`}
                  </span>
                )}
                {quest.suggestedplayers && quest.suggestedplayers > 1 && (
                  <span className="badge badge-primary">
                    <Users className="h-3 w-3 mr-1" />
                    {quest.suggestedplayers} Players
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => copyToClipboard(`.quest add ${quest.entry}`, 'addquest')}
                className={`btn ${copiedItem === 'addquest' ? 'btn-success' : 'btn-primary'}`}
                title="Copy add quest command"
              >
                {copiedItem === 'addquest' ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                Copy Command
              </button>
            </div>
          </div>

          {(quest.nextquestinchain || quest.prevquestinchain) && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <h3 className="font-semibold text-amber-800 mb-3 flex items-center">
                <LinkIcon className="h-4 w-4 mr-2" />
                Quest Chain
              </h3>
              <div className="space-y-2">
                {quest.prevquestinchain && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-700">Previous Quest:</span>
                    <Link 
                      href={`/browse/quests/${quest.prevquestinchain}`}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      #{quest.prevquestinchain} {quest.prevquestinchain_title && `- ${quest.prevquestinchain_title}`}
                    </Link>
                  </div>
                )}
                {quest.nextquestinchain && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-700">Next Quest:</span>
                    <Link 
                      href={`/browse/quests/${quest.nextquestinchain}`}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      #{quest.nextquestinchain} {quest.nextquestinchain_title && `- ${quest.nextquestinchain_title}`}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Info className="h-5 w-5 mr-2" />
                Quest Description
              </h3>
              <div className="space-y-4">
                {quest.details && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Details:</h4>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded">{quest.details}</p>
                  </div>
                )}
                {quest.objectives && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Objectives:</h4>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded">{quest.objectives}</p>
                  </div>
                )}
                {quest.offerrewardtext && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Completion Text:</h4>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded">{quest.offerrewardtext}</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Star className="h-5 w-5 mr-2" />
                Quest Properties
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Quest Level:</span>
                  <span className="font-medium">{quest.questlevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Min Level:</span>
                  <span className="font-medium">{quest.minlevel}</span>
                </div>
                {quest.maxlevel && quest.maxlevel > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Max Level:</span>
                    <span className="font-medium">{quest.maxlevel}</span>
                  </div>
                )}
                {quest.suggestedplayers && quest.suggestedplayers > 1 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Suggested Players:</span>
                    <span className="font-medium">{quest.suggestedplayers}</span>
                  </div>
                )}
                {quest.limittime && quest.limittime > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Time Limit:</span>
                    <span className="font-medium text-red-600">{formatTime(quest.limittime)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Quest Flags:</span>
                  <span className="font-medium">{quest.questflags}</span>
                </div>
                {quest.exclusivegroup && quest.exclusivegroup !== 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Exclusive Group:</span>
                    <span className="font-medium">{quest.exclusivegroup}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Crown className="h-5 w-5 mr-2 text-yellow-500" />
              Quest Rewards
            </h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Experience & Money</h4>
                <div className="space-y-2">
                  {quest.rewardxp && quest.rewardxp > 0 && (
                    <div className="flex justify-between bg-purple-50 p-2 rounded">
                      <span>Experience:</span>
                      <span className="font-medium text-purple-600">{quest.rewardxp.toLocaleString()} XP</span>
                    </div>
                  )}
                  {quest.rewardmoney && quest.rewardmoney > 0 && (
                    <div className="flex justify-between bg-yellow-50 p-2 rounded">
                      <span>Money Reward:</span>
                      <span className="font-medium text-yellow-600">{formatPrice(quest.rewardmoney)}</span>
                    </div>
                  )}
                  {quest.rewardreqmoney && quest.rewardreqmoney > 0 && (
                    <div className="flex justify-between bg-red-50 p-2 rounded">
                      <span>Money Required:</span>
                      <span className="font-medium text-red-600">{formatPrice(quest.rewardreqmoney)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Items */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Item Rewards</h4>
                <div className="space-y-3">
                  {renderRewardItems('reward').length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-2">Fixed Rewards:</h5>
                      <div className="space-y-1">
                        {renderRewardItems('reward')}
                      </div>
                    </div>
                  )}
                  
                  {renderRewardItems('choice').length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-2">Choose One:</h5>
                      <div className="space-y-1">
                        {renderRewardItems('choice')}
                      </div>
                    </div>
                  )}
                  
                  {renderRewardItems('reward').length === 0 && renderRewardItems('choice').length === 0 && (
                    <p className="text-gray-500 text-sm">No item rewards</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">GM Commands</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                onClick={() => copyToClipboard(`.quest add ${quest.entry}`, 'add')}
                className={`btn ${copiedItem === 'add' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'add' ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Add Quest
              </button>
              <button
                onClick={() => copyToClipboard(`.quest complete ${quest.entry}`, 'complete')}
                className={`btn ${copiedItem === 'complete' ? 'btn-success' : 'btn-warning'} text-left justify-start`}
              >
                {copiedItem === 'complete' ? <Check className="h-4 w-4 mr-2" /> : <Star className="h-4 w-4 mr-2" />}
                Complete Quest
              </button>
              <button
                onClick={() => copyToClipboard(`.quest remove ${quest.entry}`, 'remove')}
                className={`btn ${copiedItem === 'remove' ? 'btn-success' : 'btn-secondary'} text-left justify-start`}
              >
                {copiedItem === 'remove' ? <Check className="h-4 w-4 mr-2" /> : <AlertCircle className="h-4 w-4 mr-2" />}
                Remove Quest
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