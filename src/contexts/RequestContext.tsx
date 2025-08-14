'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface AIRequest {
  id: string;
  type: 'item' | 'quest' | 'quest-chain' | 'npc';
  prompt: string;
  context?: string;
  model: string;
  status: 'pending' | 'generating' | 'completed' | 'error';
  startTime: number;
  endTime?: number;
  result?: {
    data: any;
    sql: string;
  };
  error?: string;
}

interface RequestContextType {
  requests: AIRequest[];
  activeRequest: AIRequest | null;
  createRequest: (type: AIRequest['type'], prompt: string, context?: string, model?: string) => string;
  updateRequest: (id: string, updates: Partial<AIRequest>) => void;
  setActiveRequest: (id: string | null) => void;
  getRequest: (id: string) => AIRequest | undefined;
  removeRequest: (id: string) => void;
  clearOldRequests: () => void;
}

const RequestContext = createContext<RequestContextType | undefined>(undefined);

interface RequestProviderProps {
  children: ReactNode;
}

export function RequestProvider({ children }: RequestProviderProps) {
  const [requests, setRequests] = useState<AIRequest[]>([]);
  const [activeRequest, setActiveRequestState] = useState<AIRequest | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ai_requests');
      if (saved) {
        const parsedRequests = JSON.parse(saved);
        setRequests(parsedRequests);
        
        // Find and set active request if any
        const active = parsedRequests.find((req: AIRequest) => 
          req.status === 'generating' || req.status === 'pending'
        );
        if (active) {
          setActiveRequestState(active);
        }
      }
    } catch (error) {
      console.error('Error loading requests from localStorage:', error);
    }
  }, []);


  useEffect(() => {
    try {
      localStorage.setItem('ai_requests', JSON.stringify(requests));
    } catch (error) {
      console.error('Error saving requests to localStorage:', error);
    }
  }, [requests]);

  const createRequest = (
    type: AIRequest['type'], 
    prompt: string, 
    context?: string, 
    model: string = 'llama3.2'
  ): string => {
    const id = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newRequest: AIRequest = {
      id,
      type,
      prompt,
      context,
      model,
      status: 'pending',
      startTime: Date.now()
    };

    setRequests(prev => {

      const updated = [newRequest, ...prev.slice(0, 9)];
      return updated;
    });

    setActiveRequestState(newRequest);
    return id;
  };

  const updateRequest = (id: string, updates: Partial<AIRequest>) => {
    setRequests(prev => prev.map(req => 
      req.id === id ? { ...req, ...updates } : req
    ));


    if (activeRequest?.id === id) {
      setActiveRequestState(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const setActiveRequest = (id: string | null) => {
    if (id) {
      const request = requests.find(req => req.id === id);
      setActiveRequestState(request || null);
    } else {
      setActiveRequestState(null);
    }
  };

  const getRequest = (id: string): AIRequest | undefined => {
    return requests.find(req => req.id === id);
  };

  const removeRequest = (id: string) => {
    setRequests(prev => prev.filter(req => req.id !== id));
    if (activeRequest?.id === id) {
      setActiveRequestState(null);
    }
  };

  const clearOldRequests = () => {

    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    setRequests(prev => prev.filter(req => 
      req.status === 'pending' || 
      req.status === 'generating' || 
      req.startTime > oneDayAgo
    ));
  };

  const value: RequestContextType = {
    requests,
    activeRequest,
    createRequest,
    updateRequest,
    setActiveRequest,
    getRequest,
    removeRequest,
    clearOldRequests
  };

  return (
    <RequestContext.Provider value={value}>
      {children}
    </RequestContext.Provider>
  );
}

export function useRequests() {
  const context = useContext(RequestContext);
  if (context === undefined) {
    throw new Error('useRequests must be used within a RequestProvider');
  }
  return context;
}
