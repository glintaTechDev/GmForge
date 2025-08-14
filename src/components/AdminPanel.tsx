'use client';

import { useState } from 'react';
import { Info, Power, RotateCcw, Save, Users, Megaphone, Database, ClipboardList, Search, Download } from 'lucide-react';

export default function AdminPanel() {
  const [cmd, setCmd] = useState('');
  const [output, setOutput] = useState('No commands executed yet...');
  const [isRunning, setIsRunning] = useState(false);

  const run = async (c: string) => {
    if (!c) return;
    setIsRunning(true);
    try {
      const res = await fetch('/api/ra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: c })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Command failed');
      setOutput(data.output || '(no output)');
    } catch (e: any) {
      setOutput(`Error: ${e.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const quick = {
    serverInfo: () => run('.server info'),
    shutdown60: () => run('.server shutdown 60'),
    restart30: () => run('.server restart 30'),
    saveAll: () => run('.saveall'),
    online: () => run('.server plimit 0'),
    savePlayers: () => run('.saveall'),
    announceMaint: () => run('.announce Server maintenance starting soon.'),
    listAccounts: () => run('.account list'),
    debugInfo: () => run('.debug info'),
    showMotd: () => run('.server motd'),
    listItems: () => run('.lookup item sword'),
    lookupPlayer: () => run('.lookup player name'),
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Server Administration</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card content-padding">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Execute Server Command</h3>
          <div className="flex gap-2 mb-6">
            <input
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="Enter server command (e.g., .server info)"
              className="input flex-1"
              onKeyPress={(e) => e.key === 'Enter' && cmd && !isRunning && run(cmd)}
            />
            <button
              onClick={() => run(cmd)}
              disabled={!cmd || isRunning}
              className="btn btn-primary"
              title="Run"
            >
              {isRunning ? '⏳' : '▶️'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button onClick={quick.serverInfo} className="btn btn-secondary text-left justify-start"><Info className="w-4 h-4 mr-2"/> Server Information</button>
            <button onClick={quick.shutdown60} className="btn btn-warning text-left justify-start"><Power className="w-4 h-4 mr-2"/> Shutdown in 60s</button>
            <button onClick={quick.restart30} className="btn btn-warning text-left justify-start"><RotateCcw className="w-4 h-4 mr-2"/> Restart in 30s</button>
            <button onClick={quick.saveAll} className="btn btn-success text-left justify-start"><Save className="w-4 h-4 mr-2"/> Save All Data</button>
            <button onClick={quick.online} className="btn btn-secondary text-left justify-start"><Users className="w-4 h-4 mr-2"/> Online Players</button>
            <button onClick={quick.savePlayers} className="btn btn-success text-left justify-start"><Database className="w-4 h-4 mr-2"/> Save All Players</button>
            <button onClick={quick.announceMaint} className="btn btn-secondary text-left justify-start"><Megaphone className="w-4 h-4 mr-2"/> Announce Maintenance</button>
            <button onClick={quick.listAccounts} className="btn btn-secondary text-left justify-start"><ClipboardList className="w-4 h-4 mr-2"/> List Accounts</button>
            <button onClick={quick.debugInfo} className="btn btn-muted text-left justify-start"><Search className="w-4 h-4 mr-2"/> Debug Information</button>
            <button onClick={quick.showMotd} className="btn btn-secondary text-left justify-start"><Info className="w-4 h-4 mr-2"/> Show MOTD</button>
            <button onClick={quick.listItems} className="btn btn-secondary text-left justify-start"><Database className="w-4 h-4 mr-2"/> List Items</button>
            <button onClick={quick.lookupPlayer} className="btn btn-secondary text-left justify-start"><Search className="w-4 h-4 mr-2"/> Lookup Player</button>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold text-gray-900 mb-3">Command Output</h4>
            <div className="border border-gray-200 rounded-lg bg-gray-50 p-4 min-h-[160px] whitespace-pre-wrap text-sm text-gray-800 font-mono">
              {output}
            </div>
            <div className="text-right mt-2">
              <button onClick={() => setOutput('No commands executed yet...')} className="text-sm text-gray-500 hover:text-gray-700">Clear</button>
            </div>
          </div>
        </div>

        <div className="card content-padding">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">RA Setup</h3>
          <ol className="list-decimal list-inside text-sm text-gray-700 space-y-2">
            <li>Add <code className="bg-gray-100 px-2 py-1 rounded text-xs">Ra.Enable = 1</code> to <code className="bg-gray-100 px-2 py-1 rounded text-xs">mangosd.conf</code></li>
            <li>Create admin: <code className="bg-gray-100 px-2 py-1 rounded text-xs">.account create admin admin</code></li>
            <li>Set GM level: <code className="bg-gray-100 px-2 py-1 rounded text-xs">.account set gmlevel admin 3</code></li>
            <li>Restart <code className="bg-gray-100 px-2 py-1 rounded text-xs">mangosd.exe</code></li>
          </ol>
          <p className="mt-4 text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">⚠️ Warning: Commands execute directly on the server and affect all players.</p>
        </div>
      </div>
    </div>
  );
}


