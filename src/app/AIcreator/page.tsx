'use client';

import { useState, useEffect } from 'react';
import { useRequests } from '@/contexts/RequestContext';
import { 
  Sword, 
  ScrollText, 
  Users, 
  Bot, 
  Copy, 
  CheckCircle,
  Loader2,
  Zap,
  Database,
  Sparkles,
  FileText,
  Edit,
  Save,
  X,
  AlertCircle,
  Package
} from 'lucide-react';

type ContentType = 'item' | 'quest' | 'npc' | 'quest-chain';

interface GeneratedContent {
  type: ContentType;
  data: any;
  sql: string;
  generationTime?: number;
}

export default function AICreatorPage() {
  const { requests, activeRequest, createRequest, updateRequest, setActiveRequest } = useRequests();
  const [selectedType, setSelectedType] = useState<ContentType>('item');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null);
  const [generationDuration, setGenerationDuration] = useState<number | null>(null);
  const [availableModels, setAvailableModels] = useState<Array<{ name: string; size: number }>>([]);
  const [selectedModel, setSelectedModel] = useState('llama3.2');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [smartContext, setSmartContext] = useState('');
  const [isLoadingContext, setIsLoadingContext] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedData, setEditedData] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    checkOllamaStatus();
  }, []);

  // Load active request data when active request changes
  useEffect(() => {
    if (activeRequest) {
      setSelectedType(activeRequest.type);
      setPrompt(activeRequest.prompt);
      setSmartContext(activeRequest.context || '');
      setSelectedModel(activeRequest.model);
      
      // If request is completed, add to generated content
      if (activeRequest.status === 'completed' && activeRequest.result) {
        setGeneratedContent(prev => {
            // Check if already exists to avoid duplicates
          const exists = prev.some(item => 
            item.type === activeRequest.type && 
            JSON.stringify(item.data) === JSON.stringify(activeRequest.result?.data)
          );
          
          if (!exists && activeRequest.result?.data && activeRequest.result?.sql) {
            return [...prev, {
              type: activeRequest.type,
              data: activeRequest.result.data,
              sql: activeRequest.result.sql,
              generationTime: activeRequest.endTime ? activeRequest.endTime - activeRequest.startTime : undefined
            }];
          }
          return prev;
        });
      }
    }
  }, [activeRequest]);

  // Update timer every second when generating
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating && generationStartTime) {
      interval = setInterval(() => {
        setCurrentTime(Date.now());
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isGenerating, generationStartTime]);

  const checkOllamaStatus = async () => {
    try {
      const response = await fetch('/api/ai/status');
      if (response.ok) {
        const data = await response.json();
        setOllamaStatus(data.status);
        if (data.models) {
          setAvailableModels(data.models);
          if (data.models.length > 0 && !data.models.find((m: any) => m.name === selectedModel)) {
            setSelectedModel(data.models[0].name);
          }
        }
      } else {
        setOllamaStatus('disconnected');
      }
    } catch (error) {
      setOllamaStatus('disconnected');
    }
  };

  const fetchSmartContext = async () => {
    if (!prompt.trim()) return;

    setIsLoadingContext(true);
    try {
      const response = await fetch('/api/ai/context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: prompt,
          type: selectedType,
          limit: 5
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSmartContext(data.summary || 'No relevant database context found.');
      }
    } catch (error) {
      console.error('Error fetching context:', error);
      setSmartContext('Failed to fetch database context.');
    } finally {
      setIsLoadingContext(false);
    }
  };

  const generateContent = async () => {
    if (!prompt.trim()) {
      alert('Please provide a prompt describing what you want to create');
      return;
    }

    const requestId = createRequest(selectedType, prompt.trim(), smartContext, selectedModel);
    
    setIsGenerating(true);
    setGenerationStartTime(Date.now());
    setGenerationDuration(null);

    updateRequest(requestId, { status: 'generating' });

    try {
      const requestBody = {
        type: selectedType,
        context: smartContext || '', 
        requirements: prompt.trim(),
        model: selectedModel
      };

      console.log('Sending generation request:', requestBody);

      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Generation error response:', errorData);
        
        updateRequest(requestId, { 
          status: 'error', 
          error: errorData.error || 'Generation failed',
          endTime: Date.now()
        });
        
        throw new Error(errorData.error || 'Generation failed');
      }

      const result = await response.json();
      const duration = generationStartTime ? Date.now() - generationStartTime : 0;
      setGenerationDuration(duration);
      
      updateRequest(requestId, { 
        status: 'completed',
        result: {
          data: result.data,
          sql: result.sql
        },
        endTime: Date.now()
      });
      
      setGeneratedContent(prev => [...prev, {
        type: selectedType,
        data: result.data,
        sql: result.sql,
        generationTime: duration
      }]);
    } catch (error) {
      console.error('Generation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Generation failed: ${errorMessage}\n\nPlease check the console for more details and ensure Ollama is running.`);
    } finally {
      setIsGenerating(false);
      setGenerationStartTime(null);
    }
  };

  const insertToDatabase = async (content: GeneratedContent) => {
    // Show confirmation dialog with details
    const confirmed = window.confirm(
      `⚠️ DATABASE INSERT CONFIRMATION ⚠️\n\n` +
      `Are you sure you want to insert this ${content.type} into the database?\n\n` +
      `Entry ID: ${content.data?.entry || 'Unknown'}\n` +
      `Name: ${content.data?.name || content.data?.title || 'Unknown'}\n\n` +
      `⚠️ This action cannot be undone! ⚠️\n\n` +
      `Click OK to proceed or Cancel to abort.`
    );
    
    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch('/api/database/insert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: content.type,
          data: content.data,
          sql: content.sql
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(`✅ SUCCESS!\n\n${content.type} successfully inserted into database!\n\nEntry ID: ${content.data?.entry}`);
      } else {
        const error = await response.json();
        alert(`❌ FAILED!\n\nFailed to insert into database:\n${error.message}`);
      }
    } catch (error) {
      console.error('Error inserting to database:', error);
      alert('❌ ERROR!\n\nUnexpected error inserting to database.\nCheck console for details.');
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback(`${type} copied to clipboard!`);
      setTimeout(() => setCopyFeedback(null), 3000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditedData({ ...generatedContent[index].data });
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setEditedData(null);
  };

  const saveEdits = async () => {
    if (editingIndex === null || !editedData) return;

    try {
      const { sqlGenerator } = await import('@/lib/sql-generator');
      let newSQL = '';
      
      switch (generatedContent[editingIndex].type) {
        case 'item':
          newSQL = sqlGenerator.generateItemSQL(editedData);
          break;
        case 'quest':
          newSQL = sqlGenerator.generateQuestSQL(editedData);
          break;
        case 'npc':
          newSQL = sqlGenerator.generateNPCSQL(editedData);
          break;
      }

      setGeneratedContent(prev => 
        prev.map((content, index) => 
          index === editingIndex 
            ? { ...content, data: editedData, sql: newSQL }
            : content
        )
      );

      setEditingIndex(null);
      setEditedData(null);
    } catch (error) {
      console.error('Error saving edits:', error);
      setGeneratedContent(prev => 
        prev.map((content, index) => 
          index === editingIndex 
            ? { ...content, data: editedData }
            : content
        )
      );
      setEditingIndex(null);
      setEditedData(null);
    }
  };

  const exportAllSQL = () => {
    const allSQL = generatedContent.map(content => content.sql).join('\n\n');
    const blob = new Blob([allSQL], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'generated_content.sql';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getTypeIcon = (type: ContentType) => {
    switch (type) {
      case 'item': return <Sword className="h-5 w-5" />;
      case 'quest': return <ScrollText className="h-5 w-5" />;
      case 'quest-chain': return <ScrollText className="h-5 w-5" />;
      case 'npc': return <Users className="h-5 w-5" />;
    }
  };

  const getTypeColor = (type: ContentType) => {
    switch (type) {
      case 'item': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'quest': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'quest-chain': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'npc': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Content Creator</h1>
        <p className="text-gray-600">
          Create WoW items, quests, and NPCs with intelligent AI assistance
        </p>
      </div>

      <div className="card content-padding">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Bot className="h-6 w-6 text-gray-600" />
            <div>
              <h3 className="font-semibold text-gray-900">AI Status</h3>
              <p className="text-sm text-gray-600">
                {ollamaStatus === 'connected' && 'AI is ready and connected'}
                {ollamaStatus === 'disconnected' && 'AI is not available - Please ensure Ollama is running on localhost:11434'}
                {ollamaStatus === 'checking' && 'Checking AI status...'}
              </p>
            </div>
          </div>
          <div className={`h-3 w-3 rounded-full ${
            ollamaStatus === 'connected' ? 'bg-green-500' :
            ollamaStatus === 'disconnected' ? 'bg-red-500' : 'bg-yellow-500'
          }`} />
        </div>

        {ollamaStatus === 'connected' && availableModels.length > 0 && (
          <div className="mt-4 flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Model:</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="input flex-1 max-w-xs"
            >
              {availableModels.map((model) => (
                <option key={model.name} value={model.name}>
                  {model.name} ({(model.size / 1e9).toFixed(1)}GB)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card content-padding">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">What do you want to create?</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {(['item', 'quest', 'quest-chain', 'npc'] as ContentType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    selectedType === type
                      ? getTypeColor(type)
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex flex-col items-center space-y-2">
                    {getTypeIcon(type)}
                    <span className="font-medium capitalize">{type}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="card content-padding">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Describe what you want</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  AI Prompt
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Describe the ${selectedType.replace('-', ' ')} you want to create. For example:

${selectedType === 'item' ? 'A legendary two-handed sword that glows with fire, deals bonus fire damage, and has high attack power. It should be level 60 and bind on pickup.' : 
  selectedType === 'quest' ? 'A quest giver in Goldshire who needs help with wolves threatening the town. Players must kill 10 wolves and return for a reward.' :
  selectedType === 'quest-chain' ? 'A 3-part quest chain starting in Goldshire about investigating strange wolf behavior, leading to discovering corruption in the forest.' :
  'A friendly blacksmith NPC in Stormwind who sells rare weapons and armor. He should have a beard, wear leather apron, and offer training for blacksmithing.'}`}
                  className="input w-full h-32 resize-none"
                />
              </div>

              <div className="flex items-center space-x-4">
                <button
                  disabled={true}
                  onClick={fetchSmartContext}
                  className={`btn btn-secondary ${isLoadingContext ? 'opacity-50' : ''}`}
                >
                  {isLoadingContext ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Loading Context...
                    </>
                  ) : (
                    <>
                      <Database className="h-4 w-4 mr-2" />
                      Get Smart Context (Optional)
                    </>
                  )}
                </button>
                
                <button
                  onClick={generateContent}
                  disabled={!prompt.trim() || isGenerating || ollamaStatus !== 'connected'}
                  className={`btn btn-primary ${isGenerating ? 'opacity-50' : ''}`}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      <span className="flex items-center">
                        Generating...
                        {generationStartTime && (
                          <span className="ml-2 text-sm opacity-75">
                            ({Math.floor((currentTime - generationStartTime) / 1000)}s)
                          </span>
                        )}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}
                    </>
                  )}
                </button>
              </div>
              
              <p className="text-sm text-gray-600 mt-2">
                💡 <strong>Tip:</strong> You can generate content directly, or use "Get Smart Context" first to see similar existing content for better results.
              </p>
            </div>
          </div>

          {smartContext && (
            <div className="card content-padding">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Database Context</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">{smartContext}</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card content-padding">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Tips</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex items-start space-x-2">
                <Zap className="h-4 w-4 mt-0.5 text-blue-500 flex-shrink-0" />
                <span>Be specific about stats, level requirements, and appearance</span>
              </div>
              <div className="flex items-start space-x-2">
                <Database className="h-4 w-4 mt-0.5 text-green-500 flex-shrink-0" />
                <span>Use "Get Smart Context" to see similar existing content</span>
              </div>
              <div className="flex items-start space-x-2">
                <FileText className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
                <span>Generated SQL can be directly imported into your database</span>
              </div>
            </div>
          </div>

          <div className="card content-padding">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Examples</h3>
            <div className="space-y-3">
              <div>
                <h4 className="font-medium text-gray-800 text-sm">Item:</h4>
                <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded mt-1">
                  "A rare staff for mages with +spell power and mana regeneration, level 40 requirement"
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 text-sm">Quest:</h4>
                <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded mt-1">
                  "A quest in Goldshire where players help kill wolves threatening the town"
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 text-sm">NPC:</h4>
                <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded mt-1">
                  "A friendly blacksmith in Stormwind who sells weapons and offers training"
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {generatedContent.length > 0 && (
        <div className="card content-padding">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Generated Content</h3>
            <div className="flex items-center space-x-4">
              {copyFeedback && (
                <div className="flex items-center text-green-600 text-sm">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  {copyFeedback}
                </div>
              )}
              <button
                onClick={exportAllSQL}
                className="btn btn-secondary btn-sm"
              >
                <FileText className="h-4 w-4 mr-2" />
                Export All SQL
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {generatedContent.map((content, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-blue-100">
                        {getTypeIcon(content.type)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 capitalize text-lg">{content.type}</h3>
                        <div className="flex items-center space-x-3 text-sm text-gray-600">
                          <span>
                            {Array.isArray(content.data) ? 
                              `${content.data.length} ${content.type}s` : 
                              `#${content.data.entry || 'N/A'}`
                            }
                          </span>
                          {content.generationTime && (
                            <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                              Generated in {Math.round(content.generationTime / 1000)}s
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {editingIndex !== index && (
                        <button
                          onClick={() => startEditing(index)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(content.data, null, 2), 'Data')}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Copy Data"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => insertToDatabase(content)}
                        className="px-3 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white font-medium rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-lg border-2 border-red-400 animate-pulse"
                        title="⚠️ INSERT TO DATABASE - PERMANENT ACTION!"
                      >
                        <Database className="h-4 w-4 mr-1 inline" />
                        INSERT DB
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {Array.isArray(content.data) ? (
                    /* Quest Chain Display */
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-medium text-gray-800">Quest Chain ({content.data.length} quests)</h4>
                        <button
                          onClick={() => startEditing(index)}
                          className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                        >
                          <Edit className="h-3 w-3 mr-1 inline" />
                          Edit Chain
                        </button>
                      </div>
                      
                      {editingIndex === index ? (
                        /* Quest Chain Editing Mode */
                        <div className="space-y-4">
                          {(editedData as any[])?.map((quest: any, questIndex: number) => (
                            <div key={questIndex} className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                              <div className="flex items-center justify-between mb-3">
                                <span className="px-2 py-1 text-xs bg-blue-600 text-white rounded-full font-medium">
                                  Editing Quest {questIndex + 1}
                                </span>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                    <input
                                      type="text"
                                      value={quest.title || ''}
                                      onChange={(e) => setEditedData((prev: any[]) => 
                                        prev.map((q, i) => i === questIndex ? {...q, title: e.target.value} : q)
                                      )}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Details</label>
                                    <textarea
                                      value={quest.details || ''}
                                      onChange={(e) => setEditedData((prev: any[]) => 
                                        prev.map((q, i) => i === questIndex ? {...q, details: e.target.value} : q)
                                      )}
                                      rows={3}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Objectives</label>
                                    <textarea
                                      value={quest.objectives || ''}
                                      onChange={(e) => setEditedData((prev: any[]) => 
                                        prev.map((q, i) => i === questIndex ? {...q, objectives: e.target.value} : q)
                                      )}
                                      rows={2}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                  </div>
                                </div>
                                
                                <div className="space-y-3">
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Quest Level</label>
                                      <input
                                        type="number"
                                        value={quest.questlevel || 0}
                                        onChange={(e) => setEditedData((prev: any[]) => 
                                          prev.map((q, i) => i === questIndex ? {...q, questlevel: parseInt(e.target.value) || 0} : q)
                                        )}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Min Level</label>
                                      <input
                                        type="number"
                                        value={quest.minlevel || 0}
                                        onChange={(e) => setEditedData((prev: any[]) => 
                                          prev.map((q, i) => i === questIndex ? {...q, minlevel: parseInt(e.target.value) || 0} : q)
                                        )}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Reward Money</label>
                                    <input
                                      type="number"
                                      value={quest.rewardmoney || 0}
                                      onChange={(e) => setEditedData((prev: any[]) => 
                                        prev.map((q, i) => i === questIndex ? {...q, rewardmoney: parseInt(e.target.value) || 0} : q)
                                      )}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Previous Quest ID</label>
                                      <input
                                        type="number"
                                        value={quest.prevquestid || 0}
                                        onChange={(e) => setEditedData((prev: any[]) => 
                                          prev.map((q, i) => i === questIndex ? {...q, prevquestid: parseInt(e.target.value) || 0} : q)
                                        )}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Next Quest ID</label>
                                      <input
                                        type="number"
                                        value={quest.nextquestinchain || 0}
                                        onChange={(e) => setEditedData((prev: any[]) => 
                                          prev.map((q, i) => i === questIndex ? {...q, nextquestinchain: parseInt(e.target.value) || 0} : q)
                                        )}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                          
                          <div className="flex items-center space-x-3 pt-4 border-t border-gray-200">
                            <button
                              onClick={saveEdits}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                              <Save className="h-4 w-4 mr-2 inline" />
                              Save Chain
                            </button>
                            <button
                              onClick={cancelEditing}
                              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                            >
                              <X className="h-4 w-4 mr-2 inline" />
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Quest Chain View Mode */
                        <div className="space-y-3">
                          {content.data.map((quest: any, questIndex: number) => (
                            <div key={questIndex} className="border border-gray-200 rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition-colors">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center space-x-2">
                                  <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full font-medium">
                                    Quest {questIndex + 1}
                                  </span>
                                  <span className="font-medium text-gray-900">{quest.title}</span>
                                  <span className="text-sm text-gray-500">#{quest.entry}</span>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div>
                                  <div className="mb-2">
                                    <strong className="text-gray-700">Details:</strong>
                                    <p className="text-gray-600 mt-1 line-clamp-2">{quest.details}</p>
                                  </div>
                                  <div className="mb-2">
                                    <strong className="text-gray-700">Objectives:</strong>
                                    <p className="text-gray-600 mt-1 line-clamp-1">{quest.objectives}</p>
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Level:</span>
                                    <span className="font-medium">{quest.questlevel} (Min: {quest.minlevel})</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Reward Money:</span>
                                    <span className="font-medium text-yellow-600">{quest.rewardmoney} gold</span>
                                  </div>
                                  {quest.prevquestid && quest.prevquestid !== quest.entry && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Previous Quest:</span>
                                      <span className="font-medium">#{quest.prevquestid}</span>
                                    </div>
                                  )}
                                  {quest.nextquestinchain && quest.nextquestinchain !== quest.entry && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Next Quest:</span>
                                      <span className="font-medium">#{quest.nextquestinchain}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              
                              {/* Chain Issues Warning */}
                              {(quest.prevquestid === quest.entry || quest.nextquestinchain === quest.entry) && (
                                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                                  <div className="flex items-center text-red-700">
                                    <AlertCircle className="h-4 w-4 mr-2" />
                                    <span className="text-sm font-medium">Chain Link Issue:</span>
                                  </div>
                                  <p className="text-red-600 text-sm mt-1">
                                    This quest references itself. Previous quest should be #{questIndex > 0 ? content.data[questIndex - 1].entry : 'none'}.
                                  </p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : content.type === 'item' ? (
                    /* Enhanced Item Display */
                    <div className="space-y-4">
                      {editingIndex === index ? (
                        /* Comprehensive Item Editing Mode */
                        <div className="space-y-6">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium text-gray-800">Editing Item</h4>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={saveEdits}
                                className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                              >
                                <Save className="h-3 w-3 mr-1 inline" />
                                Save
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="px-3 py-1 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm"
                              >
                                <X className="h-3 w-3 mr-1 inline" />
                                Cancel
                              </button>
                            </div>
                          </div>
                          
                          {/* Basic Information */}
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Basic Information</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input
                                  type="text"
                                  value={editedData?.name || ''}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, name: e.target.value}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Entry ID</label>
                                <input
                                  type="number"
                                  value={editedData?.entry || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, entry: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                                  disabled
                                />
                              </div>
                              <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                  value={editedData?.description || ''}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, description: e.target.value}))}
                                  rows={3}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Item Properties */}
                          <div className="bg-blue-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Item Properties</h5>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Quality</label>
                                <select
                                  value={editedData?.quality || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, quality: parseInt(e.target.value)}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                  <option value={0}>Poor (Gray)</option>
                                  <option value={1}>Common (White)</option>
                                  <option value={2}>Uncommon (Green)</option>
                                  <option value={3}>Rare (Blue)</option>
                                  <option value={4}>Epic (Purple)</option>
                                  <option value={5}>Legendary (Orange)</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Item Level</label>
                                <input
                                  type="number"
                                  value={editedData?.itemlevel || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, itemlevel: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Required Level</label>
                                <input
                                  type="number"
                                  value={editedData?.requiredlevel || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, requiredlevel: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                                <select
                                  value={editedData?.class || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, class: parseInt(e.target.value)}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                  <option value={0}>Consumable</option>
                                  <option value={2}>Weapon</option>
                                  <option value={4}>Armor</option>
                                  <option value={7}>Trade Goods</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Max Count</label>
                                <input
                                  type="number"
                                  value={editedData?.maxcount || 1}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, maxcount: parseInt(e.target.value) || 1}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Stackable</label>
                                <input
                                  type="number"
                                  value={editedData?.stackable || 1}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, stackable: parseInt(e.target.value) || 1}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Durability</label>
                                <input
                                  type="number"
                                  value={editedData?.maxdurability || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, maxdurability: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Armor</label>
                                <input
                                  type="number"
                                  value={editedData?.armor || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, armor: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Pricing */}
                          <div className="bg-green-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Pricing</h5>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Buy Price (copper)</label>
                                <input
                                  type="number"
                                  value={editedData?.buyprice || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, buyprice: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Sell Price (copper)</label>
                                <input
                                  type="number"
                                  value={editedData?.sellprice || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, sellprice: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Damage Stats - Always Show All Slots */}
                          <div className="bg-red-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Damage & Weapon Stats</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {[1, 2, 3, 4, 5].map(num => {
                                const dmgMin = editedData?.[`dmg_min${num}`] || 0;
                                const dmgMax = editedData?.[`dmg_max${num}`] || 0;
                                const dmgType = editedData?.[`dmg_type${num}`] || 0;
                                
                                const getDamageTypeName = (type: number) => {
                                  const damageTypes: { [key: number]: string } = {
                                    0: 'Physical',
                                    1: 'Holy',
                                    2: 'Fire',
                                    3: 'Nature',
                                    4: 'Frost',
                                    5: 'Shadow',
                                    6: 'Arcane'
                                  };
                                  return damageTypes[type] || `Unknown (${type})`;
                                };

                                return (
                                  <div key={num} className={`bg-white p-3 rounded border ${dmgMin > 0 || dmgMax > 0 ? 'ring-2 ring-red-200' : ''}`}>
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-sm font-medium text-gray-600">Damage {num}</span>
                                      <span className="text-xs text-red-600">{getDamageTypeName(dmgType)}</span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Min</label>
                                        <input
                                          type="number"
                                          value={dmgMin}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`dmg_min${num}`]: parseFloat(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="0"
                                          step="0.1"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Max</label>
                                        <input
                                          type="number"
                                          value={dmgMax}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`dmg_max${num}`]: parseFloat(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="0"
                                          step="0.1"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Type</label>
                                        <select
                                          value={dmgType}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`dmg_type${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                        >
                                          <option value={0}>Physical</option>
                                          <option value={1}>Holy</option>
                                          <option value={2}>Fire</option>
                                          <option value={3}>Nature</option>
                                          <option value={4}>Frost</option>
                                          <option value={5}>Shadow</option>
                                          <option value={6}>Arcane</option>
                                        </select>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                              
                              {/* Attack Speed */}
                              <div className="bg-white p-3 rounded border">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm font-medium text-gray-600">Attack Speed</span>
                                  <span className="text-xs text-gray-500">milliseconds</span>
                                </div>
                                <input
                                  type="number"
                                  value={editedData?.delay || 1000}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, delay: parseInt(e.target.value) || 1000}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="1000"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Resistances */}
                          <div className="bg-purple-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Resistances</h5>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Holy Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.holy_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, holy_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Fire Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.fire_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, fire_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nature Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.nature_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, nature_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Frost Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.frost_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, frost_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shadow Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.shadow_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, shadow_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Arcane Resistance</label>
                                <input
                                  type="number"
                                  value={editedData?.arcane_res || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, arcane_res: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Stats with proper labels */}
                          <div className="bg-yellow-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Item Stats</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => {
                                const statType = editedData?.[`stat_type${num}`] || 0;
                                const statValue = editedData?.[`stat_value${num}`] || 0;
                                
                                // WoW stat type mapping
                                const getStatTypeName = (type: number) => {
                                  const statTypes: { [key: number]: string } = {
                                    0: 'None',
                                    1: 'Health',
                                    2: 'Mana', 
                                    3: 'Agility',
                                    4: 'Strength',
                                    5: 'Intellect',
                                    6: 'Spirit',
                                    7: 'Stamina',
                                    12: 'Defense Rating',
                                    13: 'Dodge Rating',
                                    14: 'Parry Rating',
                                    15: 'Block Rating',
                                    16: 'Hit Melee Rating',
                                    17: 'Hit Ranged Rating',
                                    18: 'Hit Spell Rating',
                                    19: 'Crit Melee Rating',
                                    20: 'Crit Ranged Rating',
                                    21: 'Crit Spell Rating',
                                    22: 'Hit Taken Melee Rating',
                                    23: 'Hit Taken Ranged Rating',
                                    24: 'Hit Taken Spell Rating',
                                    25: 'Crit Taken Melee Rating',
                                    26: 'Crit Taken Ranged Rating',
                                    27: 'Crit Taken Spell Rating',
                                    28: 'Haste Melee Rating',
                                    29: 'Haste Ranged Rating',
                                    30: 'Haste Spell Rating',
                                    31: 'Hit Rating',
                                    32: 'Crit Rating',
                                    33: 'Hit Taken Rating',
                                    34: 'Crit Taken Rating',
                                    35: 'Resilience Rating',
                                    36: 'Haste Rating'
                                  };
                                  return statTypes[type] || `Unknown (${type})`;
                                };

                                // Always show all stat slots
                                return (
                                  <div key={num} className={`bg-white p-3 rounded border ${statType > 0 ? 'ring-2 ring-blue-200' : ''}`}>
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-sm font-medium text-gray-600">Stat Slot {num}</span>
                                      <span className="text-xs text-blue-600">{getStatTypeName(statType)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Type ID</label>
                                        <select
                                          value={statType}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`stat_type${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                        >
                                          <option value={0}>None</option>
                                          <option value={3}>Agility</option>
                                          <option value={4}>Strength</option>
                                          <option value={5}>Intellect</option>
                                          <option value={6}>Spirit</option>
                                          <option value={7}>Stamina</option>
                                          <option value={12}>Defense Rating</option>
                                          <option value={13}>Dodge Rating</option>
                                          <option value={14}>Parry Rating</option>
                                          <option value={15}>Block Rating</option>
                                          <option value={31}>Hit Rating</option>
                                          <option value={32}>Crit Rating</option>
                                          <option value={36}>Haste Rating</option>
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Value</label>
                                        <input
                                          type="number"
                                          value={statValue}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`stat_value${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="0"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Spells - Always Show All Slots */}
                          <div className="bg-indigo-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Item Spells & Effects</h5>
                            <div className="grid grid-cols-1 gap-4">
                              {[1, 2, 3, 4, 5].map(num => {
                                const spellId = editedData?.[`spellid_${num}`] || 0;
                                const spellTrigger = editedData?.[`spelltrigger_${num}`] || 0;
                                const spellCharges = editedData?.[`spellcharges_${num}`] || 0;
                                const spellCooldown = editedData?.[`spellcooldown_${num}`] || -1;
                                
                                const getTriggerTypeName = (type: number) => {
                                  const triggerTypes: { [key: number]: string } = {
                                    0: 'Use',
                                    1: 'On Equip',
                                    2: 'Chance on Hit',
                                    4: 'Soulstone',
                                    5: 'Use with no delay',
                                    6: 'Learn Spell'
                                  };
                                  return triggerTypes[type] || `Unknown (${type})`;
                                };

                                return (
                                  <div key={num} className={`bg-white p-3 rounded border ${spellId > 0 ? 'ring-2 ring-indigo-200' : ''}`}>
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-sm font-medium text-gray-600">Spell {num}</span>
                                      <span className="text-xs text-indigo-600">{getTriggerTypeName(spellTrigger)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Spell ID</label>
                                        <input
                                          type="number"
                                          value={spellId}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`spellid_${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="0"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Trigger</label>
                                        <select
                                          value={spellTrigger}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`spelltrigger_${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                        >
                                          <option value={0}>Use</option>
                                          <option value={1}>On Equip</option>
                                          <option value={2}>Chance on Hit</option>
                                          <option value={6}>Learn Spell</option>
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Charges</label>
                                        <input
                                          type="number"
                                          value={spellCharges}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`spellcharges_${num}`]: parseInt(e.target.value) || 0}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="0"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-gray-500 mb-1">Cooldown (ms)</label>
                                        <input
                                          type="number"
                                          value={spellCooldown}
                                          onChange={(e) => setEditedData((prev: any) => ({...prev, [`spellcooldown_${num}`]: parseInt(e.target.value) || -1}))}
                                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                          placeholder="-1"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Additional Item Properties */}
                          <div className="bg-orange-50 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Additional Properties</h5>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Required Skill</label>
                                <input
                                  type="number"
                                  value={editedData?.requiredskill || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, requiredskill: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Required Skill Rank</label>
                                <input
                                  type="number"
                                  value={editedData?.requiredskillrank || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, requiredskillrank: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Required Honor Rank</label>
                                <input
                                  type="number"
                                  value={editedData?.requiredhonorrank || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, requiredhonorrank: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Area ID</label>
                                <input
                                  type="number"
                                  value={editedData?.area || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, area: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Map ID</label>
                                <input
                                  type="number"
                                  value={editedData?.map || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, map: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Duration (seconds)</label>
                                <input
                                  type="number"
                                  value={editedData?.duration || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, duration: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Extra Flags</label>
                                <input
                                  type="number"
                                  value={editedData?.extraflags || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, extraflags: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Inventory Type</label>
                                <select
                                  value={editedData?.inventorytype || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, inventorytype: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                >
                                  <option value={0}>Non-equipable</option>
                                  <option value={1}>Head</option>
                                  <option value={2}>Neck</option>
                                  <option value={3}>Shoulder</option>
                                  <option value={4}>Body</option>
                                  <option value={5}>Chest</option>
                                  <option value={6}>Waist</option>
                                  <option value={7}>Legs</option>
                                  <option value={8}>Feet</option>
                                  <option value={9}>Wrists</option>
                                  <option value={10}>Hands</option>
                                  <option value={11}>Finger</option>
                                  <option value={12}>Trinket</option>
                                  <option value={13}>Weapon</option>
                                  <option value={14}>Shield</option>
                                  <option value={15}>Ranged</option>
                                  <option value={16}>Back</option>
                                  <option value={17}>Two-Hand</option>
                                  <option value={18}>Bag</option>
                                  <option value={19}>Tabard</option>
                                  <option value={20}>Robe</option>
                                  <option value={21}>Main Hand</option>
                                  <option value={22}>Off Hand</option>
                                  <option value={23}>Holdable</option>
                                  <option value={24}>Ammo</option>
                                  <option value={25}>Thrown</option>
                                  <option value={26}>Ranged Right</option>
                                </select>
                              </div>
                              <div className="bg-white p-3 rounded border">
                                <label className="block text-xs text-gray-500 mb-1">Material</label>
                                <select
                                  value={editedData?.material || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, material: parseInt(e.target.value) || 0}))}
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                >
                                  <option value={-1}>Consumables</option>
                                  <option value={0}>Undefined</option>
                                  <option value={1}>Metal</option>
                                  <option value={2}>Wood</option>
                                  <option value={3}>Liquid</option>
                                  <option value={4}>Jewelry</option>
                                  <option value={5}>Chain</option>
                                  <option value={6}>Plate</option>
                                  <option value={7}>Cloth</option>
                                  <option value={8}>Leather</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Item Display Mode */
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium text-gray-800">Item Details</h4>
                          </div>
                          
                          <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-4 mb-4">
                            <div className="flex items-start space-x-4">
                              <div className="p-3 bg-amber-100 rounded-lg">
                                <Package className="h-6 w-6 text-amber-700" />
                              </div>
                              <div className="flex-1">
                                <h5 className="font-bold text-lg text-amber-900">{content.data.name}</h5>
                                <p className="text-amber-700 text-sm mt-1">{content.data.description}</p>
                                <div className="flex items-center space-x-4 mt-3">
                                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                    content.data.quality === 0 ? 'bg-gray-100 text-gray-700' :
                                    content.data.quality === 1 ? 'bg-gray-100 text-gray-700' :
                                    content.data.quality === 2 ? 'bg-green-100 text-green-700' :
                                    content.data.quality === 3 ? 'bg-blue-100 text-blue-700' :
                                    content.data.quality === 4 ? 'bg-purple-100 text-purple-700' :
                                    content.data.quality === 5 ? 'bg-orange-100 text-orange-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {content.data.quality === 0 ? 'Poor' :
                                     content.data.quality === 1 ? 'Common' :
                                     content.data.quality === 2 ? 'Uncommon' :
                                     content.data.quality === 3 ? 'Rare' :
                                     content.data.quality === 4 ? 'Epic' :
                                     content.data.quality === 5 ? 'Legendary' : 'Unknown'}
                                  </span>
                                  {content.data.itemlevel > 0 && (
                                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full">
                                      Item Level {content.data.itemlevel}
                                    </span>
                                  )}
                                  {content.data.requiredlevel > 0 && (
                                    <span className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded-full">
                                      Requires Level {content.data.requiredlevel}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Entry ID</div>
                              <div className="font-medium text-gray-900">#{content.data.entry}</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Class</div>
                              <div className="font-medium text-gray-900">{content.data.class || 'N/A'}</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Buy Price</div>
                              <div className="font-medium text-yellow-600">{content.data.buyprice || 0} copper</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Sell Price</div>
                              <div className="font-medium text-yellow-600">{content.data.sellprice || 0} copper</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : content.type === 'npc' ? (
                    /* Enhanced NPC Display */
                    <div className="space-y-4">
                      {editingIndex === index ? (
                        /* NPC Editing Mode */
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium text-gray-800">Editing NPC</h4>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={saveEdits}
                                className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                              >
                                <Save className="h-3 w-3 mr-1 inline" />
                                Save
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="px-3 py-1 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm"
                              >
                                <X className="h-3 w-3 mr-1 inline" />
                                Cancel
                              </button>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input
                                  type="text"
                                  value={editedData?.name || ''}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, name: e.target.value}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Subname/Title</label>
                                <input
                                  type="text"
                                  value={editedData?.subname || ''}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, subname: e.target.value}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Level</label>
                                  <input
                                    type="number"
                                    value={editedData?.minlevel || 0}
                                    onChange={(e) => setEditedData((prev: any) => ({...prev, minlevel: parseInt(e.target.value) || 0}))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Level</label>
                                  <input
                                    type="number"
                                    value={editedData?.maxlevel || 0}
                                    onChange={(e) => setEditedData((prev: any) => ({...prev, maxlevel: parseInt(e.target.value) || 0}))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                  />
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Creature Type</label>
                                <input
                                  type="number"
                                  value={editedData?.creaturetype || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, creaturetype: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Rank</label>
                                <select
                                  value={editedData?.rank || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, rank: parseInt(e.target.value)}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                  <option value={0}>Normal</option>
                                  <option value={1}>Elite</option>
                                  <option value={2}>Rare Elite</option>
                                  <option value={3}>Boss</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">NPC Flags</label>
                                <input
                                  type="number"
                                  value={editedData?.npcflag || 0}
                                  onChange={(e) => setEditedData((prev: any) => ({...prev, npcflag: parseInt(e.target.value) || 0}))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* NPC Display Mode */
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium text-gray-800">NPC Details</h4>
                          </div>
                          
                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4 mb-4">
                            <div className="flex items-start space-x-4">
                              <div className="p-3 bg-green-100 rounded-lg">
                                <Users className="h-6 w-6 text-green-700" />
                              </div>
                              <div className="flex-1">
                                <h5 className="font-bold text-lg text-green-900">{content.data.name}</h5>
                                {content.data.subname && (
                                  <p className="text-green-700 text-sm mt-1">&lt;{content.data.subname}&gt;</p>
                                )}
                                <div className="flex items-center space-x-4 mt-3">
                                  <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                                    Level {content.data.minlevel}-{content.data.maxlevel}
                                  </span>
                                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                    content.data.rank === 0 ? 'bg-gray-100 text-gray-700' :
                                    content.data.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                                    content.data.rank === 2 ? 'bg-blue-100 text-blue-700' :
                                    content.data.rank === 3 ? 'bg-red-100 text-red-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {content.data.rank === 0 ? 'Normal' :
                                     content.data.rank === 1 ? 'Elite' :
                                     content.data.rank === 2 ? 'Rare Elite' :
                                     content.data.rank === 3 ? 'Boss' : 'Unknown'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Entry ID</div>
                              <div className="font-medium text-gray-900">#{content.data.entry}</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Creature Type</div>
                              <div className="font-medium text-gray-900">{content.data.creaturetype || 'N/A'}</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">NPC Flags</div>
                              <div className="font-medium text-gray-900">{content.data.npcflag || 'None'}</div>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-gray-500 text-xs uppercase tracking-wide mb-1">Faction</div>
                              <div className="font-medium text-gray-900">{content.data.faction || 'Neutral'}</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Fallback for other content types */
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-800 mb-3">Generated Data</h4>
                        {editingIndex === index ? (
                          <div className="space-y-3">
                            {Object.entries(editedData || {}).map(([key, value]) => (
                              <div key={key} className="flex flex-col">
                                <label className="text-xs font-medium text-gray-600 mb-1 capitalize">
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </label>
                                <input
                                  type={typeof value === 'number' ? 'number' : 'text'}
                                  value={value as string | number}
                                  onChange={(e) => setEditedData((prev: any) => ({
                                    ...prev,
                                    [key]: typeof value === 'number' ? 
                                      parseInt(e.target.value) || 0 : 
                                      e.target.value
                                  }))}
                                  className="input text-xs px-2 py-1"
                                />
                              </div>
                            ))}
                            <div className="flex items-center space-x-2 pt-3">
                              <button
                                onClick={saveEdits}
                                className="btn btn-primary btn-sm"
                              >
                                <Save className="h-3 w-3 mr-1" />
                                Save
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="btn btn-muted btn-sm"
                              >
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <pre className="bg-white border border-gray-200 rounded-lg p-4 text-xs overflow-auto max-h-80">
                            {JSON.stringify(content.data, null, 2)}
                          </pre>
                        )}
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-800 mb-3">SQL Query</h4>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-600">Generated SQL</span>
                          <button
                            onClick={() => copyToClipboard(content.sql, 'SQL')}
                            className="btn btn-muted btn-sm"
                          >
                            <Copy className="h-4 w-4 mr-1" />
                            Copy SQL
                          </button>
                        </div>
                        <pre className="bg-white border border-gray-200 rounded-lg p-4 text-xs overflow-auto max-h-80 font-mono">
                          {content.sql}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}