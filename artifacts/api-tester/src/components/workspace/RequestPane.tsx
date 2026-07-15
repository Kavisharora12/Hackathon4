import { useStore, type KeyVal } from "@/lib/store";
import { Input, Textarea } from "@/components/ui/core";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { generateId, methodColorClass } from "@/lib/utils";
import { useSendDirectRequest } from "@/lib/proxyClient";
import { runScript } from "@/lib/scriptRunner";
import { CodeSnippetDialog } from "@/components/workspace/CodeSnippetDialog";
import { Play, Save, Plus, Trash2, Terminal, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function RequestPane() {
  const {
    activeRequest, setActiveRequest,
    activeEnvId, environments,
    addHistoryEntry, setActiveResponse,
    collections, saveCurrentRequest,
    setLastScriptResult, setEnvironments,
  } = useStore();
  const sendDirect = useSendDirectRequest();

  // Substitute {{VAR}} tokens from the active environment
  const substitute = (str: string) => {
    if (!str || !activeEnvId) return str;
    const env = environments.find(e => e.id === activeEnvId);
    if (!env) return str;
    let res = str;
    env.variables.forEach(v => {
      if (v.key) res = res.replace(new RegExp(`{{${v.key}}}`, 'g'), v.value);
    });
    return res;
  };

  const getEnvVars = (): Record<string, string> => {
    if (!activeEnvId) return {};
    const env = environments.find(e => e.id === activeEnvId);
    if (!env) return {};
    const vars: Record<string, string> = {};
    env.variables.forEach(v => { vars[v.key] = v.value; });
    return vars;
  };

  const applyEnvChanges = (changes: Record<string, string>) => {
    if (Object.keys(changes).length === 0) return;
    setEnvironments(prev => prev.map(env => {
      if (env.id !== activeEnvId) return env;
      const updated = { ...env };
      const vars = [...updated.variables];
      Object.entries(changes).forEach(([key, value]) => {
        const idx = vars.findIndex(v => v.key === key);
        if (idx >= 0) {
          vars[idx] = { ...vars[idx], value };
        } else {
          vars.push({ id: generateId(), key, value });
        }
      });
      updated.variables = vars;
      return updated;
    }));
  };

  // Builds the {method, url, headers, body} the request would actually send
  // (env vars substituted, auth applied) — shared by Send and "Copy as Code".
  const buildSnapshot = () => {
    let subUrl = substitute(activeRequest.url);
    if (subUrl && !subUrl.startsWith('http')) subUrl = 'https://' + subUrl;

    const headers: Record<string, string> = {};
    activeRequest.headers.filter(h => h.enabled && h.key).forEach(h => {
      headers[h.key] = substitute(h.value);
    });

    const { type, bearerToken, basicUsername, basicPassword, apiKeyKey, apiKeyValue, apiKeyAddTo } = activeRequest.auth;
    if (type === 'bearer' && bearerToken) {
      headers['Authorization'] = `Bearer ${substitute(bearerToken)}`;
    } else if (type === 'basic') {
      headers['Authorization'] = `Basic ${btoa(`${substitute(basicUsername)}:${substitute(basicPassword)}`)}`;
    } else if (type === 'apiKey' && apiKeyKey) {
      if (apiKeyAddTo === 'header') {
        headers[apiKeyKey] = substitute(apiKeyValue);
      } else if (subUrl) {
        try {
          const u = new URL(subUrl);
          u.searchParams.append(apiKeyKey, substitute(apiKeyValue));
          subUrl = u.toString();
        } catch { }
      }
    }

    let bodyStr: string | null = null;
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(activeRequest.method)) {
      if (activeRequest.bodyType === 'json' || activeRequest.bodyType === 'raw') {
        bodyStr = substitute(activeRequest.body) || null;
      } else if (activeRequest.bodyType === 'x-www-form-urlencoded') {
        const params = new URLSearchParams();
        activeRequest.formData.filter(f => f.enabled && f.key).forEach(f => {
          params.append(f.key, substitute(f.value));
        });
        bodyStr = params.toString();
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
    }

    return { method: activeRequest.method, url: subUrl, headers, body: bodyStr };
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    const req = { ...activeRequest, url: newUrl };
    try {
      const urlObj = new URL(newUrl.startsWith('http') ? newUrl : `http://${newUrl}`);
      const searchParams = urlObj.searchParams;
      if (searchParams.toString()) {
        const newParams: KeyVal[] = [];
        searchParams.forEach((val, key) => {
          newParams.push({ id: generateId(), key, value: val, enabled: true });
        });
        req.params = [...newParams, ...activeRequest.params.filter(p => !p.enabled)];
      } else {
        req.params = activeRequest.params.filter(p => !p.enabled);
      }
    } catch { /* malformed URL, that's fine */ }
    setActiveRequest(req);
  };

  const updateParams = (newParams: KeyVal[]) => {
    const req = { ...activeRequest, params: newParams };
    try {
      const urlStr = activeRequest.url.startsWith('http') ? activeRequest.url : `http://${activeRequest.url || 'localhost'}`;
      const urlObj = new URL(urlStr);
      Array.from(urlObj.searchParams.keys()).forEach(k => urlObj.searchParams.delete(k));
      newParams.filter(p => p.enabled && p.key).forEach(p => urlObj.searchParams.append(p.key, p.value));
      let newUrlString = urlObj.toString();
      if (!activeRequest.url.startsWith('http') && newUrlString.startsWith('http://')) {
        newUrlString = newUrlString.replace('http://', '');
      }
      req.url = newUrlString;
    } catch { /* ignore — url too malformed */ }
    setActiveRequest(req);
  };

  const handleSend = () => {
    if (!activeRequest.url) return;
    setActiveResponse(null);
    setLastScriptResult(null);

    let subUrl = substitute(activeRequest.url);
    if (!subUrl.startsWith('http')) subUrl = 'https://' + subUrl;

    const headers: Record<string, string> = {};
    activeRequest.headers.filter(h => h.enabled && h.key).forEach(h => {
      headers[h.key] = substitute(h.value);
    });

    const { type, bearerToken, basicUsername, basicPassword, apiKeyKey, apiKeyValue, apiKeyAddTo } = activeRequest.auth;
    if (type === 'bearer' && bearerToken) {
      headers['Authorization'] = `Bearer ${substitute(bearerToken)}`;
    } else if (type === 'basic') {
      headers['Authorization'] = `Basic ${btoa(`${substitute(basicUsername)}:${substitute(basicPassword)}`)}`;
    } else if (type === 'apiKey' && apiKeyKey) {
      if (apiKeyAddTo === 'header') {
        headers[apiKeyKey] = substitute(apiKeyValue);
      } else {
        try {
          const u = new URL(subUrl);
          u.searchParams.append(apiKeyKey, substitute(apiKeyValue));
          subUrl = u.toString();
        } catch { }
      }
    }

    let bodyStr: string | null = null;
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(activeRequest.method)) {
      if (activeRequest.bodyType === 'json' || activeRequest.bodyType === 'raw') {
        bodyStr = substitute(activeRequest.body);
      } else if (activeRequest.bodyType === 'x-www-form-urlencoded') {
        const params = new URLSearchParams();
        activeRequest.formData.filter(f => f.enabled && f.key).forEach(f => {
          params.append(f.key, substitute(f.value));
        });
        bodyStr = params.toString();
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
    }

    let preResult = undefined;
    if (activeRequest.preScript.trim()) {
      preResult = runScript(activeRequest.preScript, {
        url: subUrl,
        method: activeRequest.method,
        headers,
        body: bodyStr,
        envVars: getEnvVars(),
      });
      Object.assign(headers, preResult.headerChanges);
      preResult.headerRemovals.forEach(k => delete headers[k]);
      applyEnvChanges(preResult.envChanges);
      setLastScriptResult({ pre: preResult });
    }

    const mutation = sendDirect;

    mutation.mutate({ method: activeRequest.method, url: subUrl, headers, body: bodyStr }, {
      onSuccess: (data) => {
        addHistoryEntry(activeRequest, data);
        setActiveResponse(data);

        if (activeRequest.postScript.trim()) {
          const postResult = runScript(activeRequest.postScript, {
            url: subUrl,
            method: activeRequest.method,
            headers,
            body: bodyStr,
            envVars: getEnvVars(),
            response: {
              status: data.status,
              statusText: data.statusText,
              body: data.body,
              headers: data.headers,
            },
          });
          applyEnvChanges(postResult.envChanges);
          setLastScriptResult(prev => ({ ...prev, post: postResult }));
        }
      },
      onError: (error: any) => {
        const res = {
          status: error.status ?? 500,
          statusText: error.statusText || "Error",
          timeMs: 0,
          sizeBytes: 0,
          body: JSON.stringify(error.body || { error: "Failed to send request" }, null, 2),
          headers: {}
        };
        addHistoryEntry(activeRequest, res);
        setActiveResponse(res);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSend();
  };

  // Plain <textarea> treats Tab as "move focus to the next field", which
  // makes it impossible to indent JSON bodies or scripts. Intercept Tab so
  // it inserts a 2-space gap at the cursor instead, like a code editor.
  const handleIndent = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    onChange: (next: string) => void,
  ) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    onChange(value.slice(0, start) + '  ' + value.slice(end));
    // Restore cursor position after the inserted gap — has to happen after
    // React re-renders the textarea with the new value.
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + 2;
    });
  };

  const KeyValueTable = ({ items, onChange }: { items: KeyVal[], onChange: (items: KeyVal[]) => void }) => {
    const handleAdd = () => onChange([...items, { id: generateId(), key: "", value: "", enabled: true }]);
    const handleRemove = (id: string) => onChange(items.filter(i => i.id !== id));
    const handleUpdate = (id: string, field: keyof KeyVal, value: any) => {
      onChange(items.map(i => i.id === id ? { ...i, [field]: value } : i));
    };

    return (
      <div className="space-y-2">
        <AnimatePresence>
          {items.map((item) => (
            <motion.div 
              key={item.id} 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: 10, height: 0 }}
              transition={{ duration: 0.15 }} 
              className="flex items-stretch gap-1.5 group font-mono"
            >
              <div className="flex items-center px-2.5 bg-muted/20 border border-border rounded-md">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={e => handleUpdate(item.id, 'enabled', e.target.checked)}
                  className="accent-primary w-3.5 h-3.5 cursor-pointer rounded-sm"
                />
              </div>
              <Input
                value={item.key}
                onChange={e => handleUpdate(item.id, 'key', e.target.value)}
                placeholder="Key"
                className="flex-1 font-semibold text-xs h-9 bg-muted/10 border border-border focus-visible:ring-0 focus-visible:border-primary rounded-md placeholder:text-muted-foreground/40"
              />
              <Input
                value={item.value}
                onChange={e => handleUpdate(item.id, 'value', e.target.value)}
                placeholder="Value"
                className="flex-[2] text-xs font-semibold h-9 bg-muted/10 border border-border focus-visible:ring-0 focus-visible:border-primary rounded-md placeholder:text-muted-foreground/40"
              />
              <button
                className="w-9 flex items-center justify-center border border-border rounded-md bg-muted/10 text-muted-foreground opacity-50 group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors"
                onClick={() => handleRemove(item.id)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        <button
          className="h-9 w-full flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest font-semibold border border-dashed border-border rounded-md text-muted-foreground hover:border-primary hover:text-primary transition-colors mt-2 bg-muted/5 hover:bg-primary/5"
          onClick={handleAdd}
        >
          <Plus className="h-3.5 w-3.5" /> Add Row
        </button>
      </div>
    );
  };

  const scriptTabs = [
    { value: "params", label: "Params", badge: activeRequest.params.filter(p => p.key).length },
    { value: "headers", label: "Headers", badge: activeRequest.headers.filter(h => h.key).length },
    { value: "body", label: "Body" },
    { value: "auth", label: "Auth", dot: activeRequest.auth.type !== 'none' },
    {
      value: "scripts", label: "Scripts",
      dot: !!(activeRequest.preScript.trim() || activeRequest.postScript.trim()),
    },
  ];

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden" onKeyDown={handleKeyDown}>
      {/* Request name + save controls */}
      <div className="px-4 py-2 border-b border-border flex items-center justify-between gap-3 shrink-0 bg-muted/5">
        <Input
          value={activeRequest.name || "New Request"}
          onChange={e => setActiveRequest({ ...activeRequest, name: e.target.value })}
          className="text-lg font-bold italic uppercase tracking-wider border-none bg-transparent shadow-none px-0 w-full max-w-sm focus-visible:ring-0 placeholder:text-muted-foreground/30"
          placeholder="REQUEST NAME"
        />
        <Select
          value=""
          onValueChange={(colId) => saveCurrentRequest(colId, activeRequest.name || "Saved Request")}
        >
          <SelectTrigger className="h-7 w-auto px-3 border border-border rounded-md bg-foreground text-background hover:bg-primary hover:text-black hover:border-primary transition-colors gap-2 font-semibold uppercase tracking-wider text-[10px] focus:ring-0">
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </SelectTrigger>
          <SelectContent className="rounded-md border border-border font-mono text-xs">
            {collections.map(c => (
              <SelectItem key={c.id} value={c.id} className="font-semibold uppercase tracking-wider cursor-pointer">[{c.name}]</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Method + URL + Send */}
      <div className="p-3 border-b border-border flex items-stretch gap-2 shrink-0 bg-background">
        <Select
          value={activeRequest.method}
          onValueChange={(v: any) => setActiveRequest({ ...activeRequest, method: v })}
        >
          <SelectTrigger className={`w-[110px] font-semibold font-mono text-xs ${methodColorClass(activeRequest.method)} border border-border rounded-md bg-muted/10 focus:ring-0 h-10 tracking-widest`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-md border border-border font-mono">
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'QUERY'].map(m => (
              <SelectItem key={m} value={m} className={`font-semibold text-xs tracking-wider cursor-pointer ${methodColorClass(m)}`}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex-1 relative flex items-center">
          <Input
            value={activeRequest.url}
            onChange={handleUrlChange}
            placeholder="https://api.example.com/v1/users"
            className="font-mono font-semibold text-sm h-10 pr-20 border border-border rounded-md bg-muted/5 focus-visible:ring-0 focus-visible:border-primary placeholder:text-muted-foreground/30"
          />
        </div>

        <button
          className="h-10 px-6 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-black hover:bg-white hover:text-black min-w-[120px]"
          onClick={handleSend}
          disabled={sendDirect.isPending}
        >
          {sendDirect.isPending ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
              <Zap className="h-4 w-4" />
            </motion.div>
          ) : (
            <>
              Send
              <Play className="h-3.5 w-3.5 fill-current" />
            </>
          )}
        </button>

        <CodeSnippetDialog request={buildSnapshot()} />
      </div>

      {/* Tabs */}
      <div className="flex-1 flex flex-col min-h-0 bg-background">
        <Tabs defaultValue="params" className="flex-1 flex flex-col min-h-0">
          <div className="px-4 border-b border-border shrink-0 bg-muted/5">
            <TabsList className="bg-transparent gap-4 h-10 p-0 w-full justify-start overflow-x-auto no-scrollbar">
              {scriptTabs.map(tab => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-foreground text-muted-foreground hover:text-foreground px-1 text-[11px] font-semibold uppercase tracking-wider h-full gap-2 transition-colors relative"
                >
                  {tab.label}
                  {tab.badge != null && tab.badge > 0 && (
                    <span className="text-[9px] bg-muted-foreground/20 text-foreground px-1.5 py-0.5 rounded-md font-mono font-semibold tabular-nums leading-none">
                      {tab.badge}
                    </span>
                  )}
                  {tab.dot && <div className="absolute top-2 -right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-card relative">
            <TabsContent value="params" className="m-0 focus:outline-none">
              <KeyValueTable items={activeRequest.params} onChange={updateParams} />
            </TabsContent>

            <TabsContent value="headers" className="m-0 focus:outline-none">
              <KeyValueTable items={activeRequest.headers} onChange={h => setActiveRequest({ ...activeRequest, headers: h })} />
            </TabsContent>

            <TabsContent value="body" className="m-0 focus:outline-none flex flex-col gap-4 h-full">
              <Select value={activeRequest.bodyType} onValueChange={(v: any) => setActiveRequest({ ...activeRequest, bodyType: v })}>
                <SelectTrigger className="w-[200px] h-9 text-xs font-semibold uppercase tracking-widest border border-border rounded-md bg-muted/10 focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border border-border rounded-md font-mono">
                  <SelectItem value="json" className="font-semibold cursor-pointer">JSON</SelectItem>
                  <SelectItem value="raw" className="font-semibold cursor-pointer">RAW</SelectItem>
                  <SelectItem value="form-data" className="font-semibold cursor-pointer">FORM DATA</SelectItem>
                  <SelectItem value="x-www-form-urlencoded" className="font-semibold cursor-pointer">X-WWW-FORM-URLENCODED</SelectItem>
                </SelectContent>
              </Select>

              {(activeRequest.bodyType === 'json' || activeRequest.bodyType === 'raw') ? (
                <Textarea
                  value={activeRequest.body}
                  onChange={e => setActiveRequest({ ...activeRequest, body: e.target.value })}
                  onKeyDown={e => handleIndent(e, activeRequest.body, v => setActiveRequest({ ...activeRequest, body: v }))}
                  onBlur={() => {
                    if (activeRequest.bodyType === 'json' && activeRequest.body) {
                      try {
                        setActiveRequest({ ...activeRequest, body: JSON.stringify(JSON.parse(activeRequest.body), null, 2) });
                      } catch { }
                    }
                  }}
                  className="flex-1 resize-none font-mono font-semibold text-sm bg-muted/5 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary p-3 min-h-[200px]"
                  placeholder={activeRequest.bodyType === 'json' ? '{\n  "PAYLOAD": "READY"\n}' : "ENTER RAW BODY..."}
                  spellCheck={false}
                />
              ) : (
                <KeyValueTable items={activeRequest.formData} onChange={f => setActiveRequest({ ...activeRequest, formData: f })} />
              )}
            </TabsContent>

            <TabsContent value="auth" className="m-0 focus:outline-none h-full">
              <div className="max-w-xl space-y-6 bg-background border border-border rounded-md p-5 shadow-sm">
                <div className="space-y-2">
                  <label className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Authentication Protocol</label>
                  <Select
                    value={activeRequest.auth.type}
                    onValueChange={(v: any) => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, type: v } })}
                  >
                    <SelectTrigger className="border border-border text-xs font-semibold uppercase tracking-wider rounded-md h-9 focus:ring-0 bg-muted/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border border-border rounded-md font-mono">
                      <SelectItem value="none" className="font-semibold cursor-pointer">NONE</SelectItem>
                      <SelectItem value="bearer" className="font-semibold cursor-pointer">BEARER TOKEN</SelectItem>
                      <SelectItem value="basic" className="font-semibold cursor-pointer">BASIC AUTH</SelectItem>
                      <SelectItem value="apiKey" className="font-semibold cursor-pointer">API KEY</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <AnimatePresence mode="wait">
                  {activeRequest.auth.type === 'bearer' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
                      <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Bearer Token</label>
                      <Input
                        type="password"
                        value={activeRequest.auth.bearerToken}
                        onChange={e => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, bearerToken: e.target.value } })}
                        className="font-mono font-semibold text-sm h-9 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary bg-muted/5"
                        placeholder="ENTER TOKEN (e.g. {{TOKEN}})"
                      />
                    </motion.div>
                  )}

                  {activeRequest.auth.type === 'basic' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-5 overflow-hidden">
                      <div className="space-y-2">
                        <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Username</label>
                        <Input
                          value={activeRequest.auth.basicUsername}
                          onChange={e => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, basicUsername: e.target.value } })}
                          className="font-mono font-semibold text-sm h-9 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary bg-muted/5"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Password</label>
                        <Input
                          type="password"
                          value={activeRequest.auth.basicPassword}
                          onChange={e => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, basicPassword: e.target.value } })}
                          className="font-mono font-semibold text-sm h-9 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary bg-muted/5"
                        />
                      </div>
                    </motion.div>
                  )}

                  {activeRequest.auth.type === 'apiKey' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-5 overflow-hidden">
                      <div className="space-y-2">
                        <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Key Name</label>
                        <Input
                          value={activeRequest.auth.apiKeyKey}
                          onChange={e => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, apiKeyKey: e.target.value } })}
                          placeholder="x-api-key"
                          className="font-mono font-semibold text-sm h-9 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary bg-muted/5"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Value</label>
                        <Input
                          type="password"
                          value={activeRequest.auth.apiKeyValue}
                          onChange={e => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, apiKeyValue: e.target.value } })}
                          className="font-mono font-semibold text-sm h-9 border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary bg-muted/5"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-semibold uppercase tracking-widest text-primary">Inject Target</label>
                        <Select
                          value={activeRequest.auth.apiKeyAddTo}
                          onValueChange={(v: any) => setActiveRequest({ ...activeRequest, auth: { ...activeRequest.auth, apiKeyAddTo: v } })}
                        >
                          <SelectTrigger className="border border-border text-xs font-semibold uppercase tracking-wider rounded-md h-9 focus:ring-0 bg-muted/5">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="border border-border rounded-md font-mono">
                            <SelectItem value="header" className="font-semibold cursor-pointer">HEADER</SelectItem>
                            <SelectItem value="query" className="font-semibold cursor-pointer">QUERY PARAMS</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {activeRequest.auth.type !== 'none' && (
                  <div className="text-[10px] text-muted-foreground p-3 bg-muted/10 border-l-2 border-primary font-mono uppercase tracking-wider rounded-r">
                    Credentials will be injected automatically on execution.
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="scripts" className="m-0 focus:outline-none space-y-6 h-full flex flex-col">
              <div className="flex-1 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-primary/20 rounded-md text-primary">
                    <Terminal className="h-3.5 w-3.5" />
                  </div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    Pre-request Script
                  </label>
                </div>
                <Textarea
                  value={activeRequest.preScript}
                  onChange={e => setActiveRequest({ ...activeRequest, preScript: e.target.value })}
                  onKeyDown={e => handleIndent(e, activeRequest.preScript, v => setActiveRequest({ ...activeRequest, preScript: v }))}
                  className="flex-1 resize-none font-mono font-semibold text-xs bg-muted/5 focus:bg-background border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary p-3 min-h-[120px]"
                  placeholder={`// Example: stamp request with timestamp\npm.request.setHeader("X-Timestamp", Date.now().toString());`}
                  spellCheck={false}
                />
              </div>

              <div className="flex-1 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-primary/20 rounded-md text-primary">
                    <Terminal className="h-3.5 w-3.5" />
                  </div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    Post-response Script
                  </label>
                </div>
                <Textarea
                  value={activeRequest.postScript}
                  onChange={e => setActiveRequest({ ...activeRequest, postScript: e.target.value })}
                  onKeyDown={e => handleIndent(e, activeRequest.postScript, v => setActiveRequest({ ...activeRequest, postScript: v }))}
                  className="flex-1 resize-none font-mono font-semibold text-xs bg-muted/5 focus:bg-background border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary p-3 min-h-[120px]"
                  placeholder={`// Example: assert status\npm.test("Status is 200", () => {\n  pm.expect(pm.response.status).to.equal(200);\n});`}
                  spellCheck={false}
                />
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}