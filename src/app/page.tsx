"use client";

import Link from 'next/link';
import { 
  Activity, 
  Bot, 
  Database, 
  Server, 
  Shield, 
  Zap, 
  Users, 
  Settings, 
  FileText, 
  Monitor,
  Globe,
  Code,
  Package,
  MapPin,
  Search
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Home() {
  const [dbStats, setDbStats] = useState<any | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/health/database');
        const data = await res.json();
        setDbStats(data.dashboard || null);
      } catch {}
    };
    load();
  }, []);
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          GMForge Dashboard
        </h1>
        <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
          Full-stack administration dashboard and AI-powered toolkit for managing World of Warcraft vanilla private servers
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/health" className="group">
          <div className="card content-padding hover:shadow-lg transition-all duration-300 group-hover:border-red-200">
            <div className="flex items-start mb-4">
              <div className="bg-red-50 p-3 rounded-xl">
                <Activity className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Health Monitor
                </h3>
                <p className="text-sm text-gray-600">Real-time server diagnostics</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm text-gray-600">
              <div className="flex items-center">
                <Database className="h-4 w-4 mr-3 text-gray-400" />
                <span>MySQL connection pool monitoring</span>
              </div>
              <div className="flex items-center">
                <Monitor className="h-4 w-4 mr-3 text-gray-400" />
                <span>Query performance tracking</span>
              </div>
              <div className="flex items-center">
                <Server className="h-4 w-4 mr-3 text-gray-400" />
                <span>Service status (mangosd, realmd)</span>
              </div>
              <div className="flex items-center">
                <Settings className="h-4 w-4 mr-3 text-gray-400" />
                <span>System resource monitoring</span>
              </div>
            </div>
          </div>
        </Link>

        <Link href="/browse" className="group">
          <div className="card content-padding hover:shadow-lg transition-all duration-300 group-hover:border-green-200">
            <div className="flex items-start mb-4">
              <div className="bg-green-50 p-3 rounded-xl">
                <Database className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Database Browser
                </h3>
                <p className="text-sm text-gray-600">Explore existing content</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm text-gray-600">
              <div className="flex items-center">
                <Package className="h-4 w-4 mr-3 text-gray-400" />
                <span>Browse items with quality filters</span>
              </div>
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-3 text-gray-400" />
                <span>Search quests by level and type</span>
              </div>
              <div className="flex items-center">
                <Users className="h-4 w-4 mr-3 text-gray-400" />
                <span>Find NPCs by name and faction</span>
              </div>
              <div className="flex items-center">
                <Search className="h-4 w-4 mr-3 text-gray-400" />
                <span>Advanced filtering and pagination</span>
              </div>
            </div>
          </div>
        </Link>

        <Link href="/AIcreator" className="group">
          <div className="card content-padding hover:shadow-lg transition-all duration-300 group-hover:border-blue-200">
            <div className="flex items-start mb-4">
              <div className="bg-blue-50 p-3 rounded-xl">
                <Bot className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  AI Creator
                </h3>
                <p className="text-sm text-gray-600">AI-powered content generation</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm text-gray-600">
              <div className="flex items-center">
                <Zap className="h-4 w-4 mr-3 text-gray-400" />
                <span>Intelligent item creation</span>
              </div>
              <div className="flex items-center">
                <FileText className="h-4 w-4 mr-3 text-gray-400" />
                <span>Context-aware quest generation</span>
              </div>
              <div className="flex items-center">
                <Users className="h-4 w-4 mr-3 text-gray-400" />
                <span>Smart NPC design</span>
              </div>
              <div className="flex items-center">
                <Code className="h-4 w-4 mr-3 text-gray-400" />
                <span>SQL export for database injection</span>
              </div>
            </div>
          </div>
        </Link>
      </div>

      <div className="card content-padding">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Database Statistics</h2>
        {dbStats ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Items" value={dbStats.items} table="item_template" icon={<Database className="w-5 h-5"/>} />
            <StatCard label="Total Quests" value={dbStats.quests} table="quest_template" icon={<FileText className="w-5 h-5"/>} />
            <StatCard label="NPC Templates" value={dbStats.creatureTemplates} table="creature_template" icon={<Users className="w-5 h-5"/>} />
            <StatCard label="Creature Spawns" value={dbStats.creatureSpawns} table="creature" icon={<Globe className="w-5 h-5"/>} />
            <StatCard label="Gossip Menus" value={dbStats.gossipMenus} table="gossip_menu" icon={<ChatIcon/>} />
            <StatCard label="NPC Texts" value={dbStats.npcTexts} table="npc_text" icon={<FileText className="w-5 h-5"/>} />
            <StatCard label="Characters" value={dbStats.characters} table="characters" icon={<Users className="w-5 h-5"/>} />
            <StatCard label="Accounts" value={dbStats.accounts} table="account" icon={<Shield className="w-5 h-5"/>} />
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="loading-shimmer h-6 w-32 rounded"></div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, table, icon }: { label: string; value: number; table: string; icon: React.ReactNode }) {
  return (
    <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 hover:bg-gray-100 transition-colors duration-200">
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm font-medium text-gray-700">{label}</div>
        <div className="text-gray-500">{icon}</div>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-1">{value.toLocaleString()}</div>
      <div className="text-xs text-gray-500 font-mono">{table}</div>
    </div>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M4 4h16v12H7l-3 3V4z" />
    </svg>
  );
}
