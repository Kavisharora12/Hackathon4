import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { generateId } from './utils';
import type { ScriptResult } from './scriptRunner';

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS" | "QUERY";
export type AuthType = "none" | "bearer" | "basic" | "apiKey";

export interface KeyVal {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface RequestState {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyVal[];
  headers: KeyVal[];
  bodyType: "json" | "raw" | "form-data" | "x-www-form-urlencoded";
  body: string;
  formData: KeyVal[];
  auth: {
    type: AuthType;
    bearerToken: string;
    basicUsername: string;
    basicPassword: string;
    apiKeyKey: string;
    apiKeyValue: string;
    apiKeyAddTo: "header" | "query";
  };
  /** Pre-request JS script (runs before Send) */
  preScript: string;
  /** Post-response JS script (runs after response arrives) */
  postScript: string;
}

export interface Collection {
  id: string;
  name: string;
  requests: RequestState[];
  expanded?: boolean;
}

export interface Environment {
  id: string;
  name: string;
  variables: Omit<KeyVal, "enabled">[];
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  request: RequestState;
  response: {
    status: number;
    statusText: string;
    timeMs: number;
    sizeBytes: number;
    body: string;
    headers: Record<string, string>;
  };
}

interface StoreContextType {
  collections: Collection[];
  setCollections: React.Dispatch<React.SetStateAction<Collection[]>>;
  environments: Environment[];
  setEnvironments: React.Dispatch<React.SetStateAction<Environment[]>>;
  activeEnvId: string | null;
  setActiveEnvId: React.Dispatch<React.SetStateAction<string | null>>;
  history: HistoryEntry[];
  setHistory: React.Dispatch<React.SetStateAction<HistoryEntry[]>>;
  activeRequest: RequestState;
  setActiveRequest: React.Dispatch<React.SetStateAction<RequestState>>;
  activeResponse: HistoryEntry['response'] | null;
  setActiveResponse: React.Dispatch<React.SetStateAction<HistoryEntry['response'] | null>>;
  /** Response pinned for diffing */
  pinnedResponse: HistoryEntry['response'] | null;
  setPinnedResponse: React.Dispatch<React.SetStateAction<HistoryEntry['response'] | null>>;
  /** Last script run results (pre + post combined) */
  lastScriptResult: { pre?: ScriptResult; post?: ScriptResult } | null;
  setLastScriptResult: React.Dispatch<React.SetStateAction<{ pre?: ScriptResult; post?: ScriptResult } | null>>;

  saveCurrentRequest: (collectionId: string, name: string) => void;
  loadRequest: (req: RequestState) => void;
  addHistoryEntry: (req: RequestState, res: HistoryEntry['response']) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export const defaultRequest: RequestState = {
  id: generateId(),
  name: "New Request",
  method: "GET",
  url: "https://jsonplaceholder.typicode.com/todos/1",
  params: [],
  headers: [],
  bodyType: "json",
  body: "",
  formData: [],
  auth: {
    type: "none",
    bearerToken: "",
    basicUsername: "",
    basicPassword: "",
    apiKeyKey: "",
    apiKeyValue: "",
    apiKeyAddTo: "header",
  },
  preScript: "",
  postScript: "",
};

/** Migrate a stored RequestState to ensure new fields exist */
function migrateRequest(r: Partial<RequestState>): RequestState {
  return {
    ...defaultRequest,
    ...r,
    preScript: r.preScript ?? "",
    postScript: r.postScript ?? "",
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [collections, setCollections] = useState<Collection[]>(() => {
    const saved = localStorage.getItem('api-tester-collections');
    return saved ? JSON.parse(saved) : [{ id: generateId(), name: "My Collection", requests: [], expanded: true }];
  });

  const [environments, setEnvironments] = useState<Environment[]>(() => {
    const saved = localStorage.getItem('api-tester-environments');
    return saved ? JSON.parse(saved) : [{ id: generateId(), name: "Global", variables: [] }];
  });

  const [activeEnvId, setActiveEnvId] = useState<string | null>(() => {
    return localStorage.getItem('api-tester-active-env') || null;
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    const saved = localStorage.getItem('api-tester-history');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeRequest, setActiveRequest] = useState<RequestState>(() => {
    const saved = localStorage.getItem('api-tester-active-request');
    return saved ? migrateRequest(JSON.parse(saved)) : defaultRequest;
  });

  const [activeResponse, setActiveResponse] = useState<HistoryEntry['response'] | null>(null);
  const [pinnedResponse, setPinnedResponse] = useState<HistoryEntry['response'] | null>(null);
  const [lastScriptResult, setLastScriptResult] = useState<{ pre?: ScriptResult; post?: ScriptResult } | null>(null);

  // Sync to localStorage
  useEffect(() => { localStorage.setItem('api-tester-collections', JSON.stringify(collections)); }, [collections]);
  useEffect(() => { localStorage.setItem('api-tester-environments', JSON.stringify(environments)); }, [environments]);
  useEffect(() => { localStorage.setItem('api-tester-active-env', activeEnvId || ""); }, [activeEnvId]);
  useEffect(() => { localStorage.setItem('api-tester-history', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('api-tester-active-request', JSON.stringify(activeRequest)); }, [activeRequest]);

  const saveCurrentRequest = (collectionId: string, name: string) => {
    setCollections(prev => prev.map(c => {
      if (c.id === collectionId) {
        const existingIdx = c.requests.findIndex(r => r.id === activeRequest.id);
        const newReq = { ...activeRequest, name };
        let newRequests;
        if (existingIdx >= 0) {
          newRequests = [...c.requests];
          newRequests[existingIdx] = newReq;
        } else {
          newRequests = [...c.requests, newReq];
        }
        return { ...c, requests: newRequests, expanded: true };
      }
      return c;
    }));
    setActiveRequest(prev => ({ ...prev, name }));
  };

  const loadRequest = (req: RequestState) => {
    setActiveRequest(migrateRequest(req));
    setActiveResponse(null);
    setLastScriptResult(null);
  };

  const addHistoryEntry = (req: RequestState, res: HistoryEntry['response']) => {
    const entry: HistoryEntry = {
      id: generateId(),
      timestamp: Date.now(),
      request: req,
      response: res
    };
    setHistory(prev => [entry, ...prev].slice(0, 50));
  };

  return (
    <StoreContext.Provider value={{
      collections, setCollections,
      environments, setEnvironments,
      activeEnvId, setActiveEnvId,
      history, setHistory,
      activeRequest, setActiveRequest,
      activeResponse, setActiveResponse,
      pinnedResponse, setPinnedResponse,
      lastScriptResult, setLastScriptResult,
      saveCurrentRequest,
      loadRequest,
      addHistoryEntry
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
}
