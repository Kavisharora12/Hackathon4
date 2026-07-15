import { useState } from "react";
import { useStore } from "@/lib/store";
import { Input } from "@/components/ui/core";
import { generateId, methodColorClass } from "@/lib/utils";
import { Folder, ChevronRight, ChevronDown, Plus, MoreVertical, Trash, FileDown, Globe } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";

export function Sidebar() {
  const { collections, setCollections, history, loadRequest, environments, setEnvironments, activeEnvId, setActiveEnvId } = useStore();
  const [activeTab, setActiveTab] = useState("collections");

  const addCollection = () => {
    const name = prompt("Collection Name:");
    if (name) {
      setCollections([...collections, { id: generateId(), name, requests: [], expanded: true }]);
    }
  };

  const deleteCollection = (id: string) => {
    if (confirm("Delete collection?")) {
      setCollections(collections.filter(c => c.id !== id));
    }
  };

  const toggleCollection = (id: string) => {
    setCollections(collections.map(c => c.id === id ? { ...c, expanded: !c.expanded } : c));
  };

  const deleteRequest = (colId: string, reqId: string) => {
    if (confirm("Delete request?")) {
      setCollections(collections.map(c =>
        c.id === colId
          ? { ...c, requests: c.requests.filter(r => r.id !== reqId) }
          : c
      ));
    }
  };

  const addEnv = () => {
    const name = prompt("Environment Name:");
    if (name) {
      setEnvironments([...environments, { id: generateId(), name, variables: [] }]);
    }
  };

  const updateEnvName = (id: string, name: string) => {
    setEnvironments(environments.map(e => e.id === id ? { ...e, name } : e));
  };

  const deleteEnv = (id: string) => {
    if (confirm("Delete environment?")) {
      setEnvironments(environments.filter(e => e.id !== id));
      if (activeEnvId === id) setActiveEnvId(null);
    }
  };

  // Downloads every saved collection as a single JSON file — the closest
  // thing to a "backup", since everything otherwise lives only in this
  // browser's localStorage.
  const exportCollections = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(collections, null, 2));
    const a = document.createElement('a');
    a.setAttribute("href", dataStr);
    a.setAttribute("download", "collections.json");
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="flex flex-col h-full bg-background font-sans">
      <div className="h-12 px-4 border-b border-border flex items-center justify-between shrink-0 bg-muted/5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Navigator
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={exportCollections}
            className="h-7 w-7 rounded-md flex items-center justify-center bg-background text-muted-foreground hover:bg-foreground hover:text-background transition-colors border border-border hover:border-foreground"
            title="Export"
          >
            <FileDown className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={addCollection}
            className="h-7 w-7 rounded-md flex items-center justify-center bg-primary text-black hover:bg-white transition-colors border border-primary hover:border-white"
            title="New collection"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <div className="border-b border-border shrink-0 bg-background">
          <TabsList className="bg-transparent h-10 p-0 flex w-full">
            {[
              { id: 'collections', label: 'Endpoints' },
              { id: 'history', label: 'Log' },
              { id: 'env', label: 'Config' }
            ].map(t => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="flex-1 text-[10px] font-semibold uppercase tracking-widest rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-foreground text-muted-foreground hover:bg-muted/30 transition-colors h-full"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="collections" className="flex-1 overflow-y-auto p-3 m-0 space-y-2">
          <AnimatePresence>
            {collections.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-mono tracking-wider text-muted-foreground p-6 text-center border border-dashed border-border rounded-md bg-muted/5 mt-2">
                No endpoints configured
              </motion.div>
            )}
            {collections.map((col, idx) => (
              <motion.div 
                key={col.id} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="text-sm border border-border rounded-md bg-card overflow-hidden"
              >
                <div className="flex items-center justify-between group bg-muted/10 border-b border-border p-1.5">
                  <div
                    className="flex items-center gap-2 p-1 cursor-pointer flex-1 overflow-hidden"
                    onClick={() => toggleCollection(col.id)}
                  >
                    {col.expanded
                      ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    }
                    <Folder className="h-3.5 w-3.5 text-primary shrink-0 opacity-80" />
                    <span className="truncate text-xs font-semibold tracking-wider text-foreground uppercase">{col.name}</span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="h-6 w-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 text-muted-foreground hover:bg-foreground hover:text-background transition-all border border-transparent hover:border-foreground">
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40 rounded-md border border-border text-xs bg-background">
                      <DropdownMenuItem className="font-semibold tracking-wider cursor-pointer" onClick={() => {
                        const newName = prompt("Rename collection:", col.name);
                        if (newName) setCollections(collections.map(c => c.id === col.id ? { ...c, name: newName } : c));
                      }}>Rename</DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-border h-px" />
                      <DropdownMenuItem
                        className="text-destructive focus:bg-destructive focus:text-destructive-foreground font-semibold tracking-wider cursor-pointer"
                        onClick={() => deleteCollection(col.id)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <AnimatePresence>
                  {col.expanded && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden bg-background"
                    >
                      <div className="space-y-0.5 p-1.5">
                        {col.requests.length === 0 && (
                          <div className="text-[10px] text-muted-foreground py-2 px-3 tracking-widest font-mono uppercase">Empty Group</div>
                        )}
                        {col.requests.map((req, i) => (
                          <motion.div 
                            key={req.id} 
                            initial={{ opacity: 0, x: -5 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.03 }}
                            className="flex items-center justify-between group hover:bg-muted/30 p-1.5 rounded-md cursor-pointer border border-transparent transition-colors"
                            onClick={() => loadRequest(req)}
                          >
                            <div className="flex items-center gap-2 flex-1 overflow-hidden">
                              <span className={`text-[9px] px-1 py-0.5 rounded-sm font-mono font-semibold w-12 text-center shrink-0 tracking-wider ${methodColorClass(req.method)} bg-muted/20 border border-border/50`}>
                                {req.method}
                              </span>
                              <span className="truncate text-xs font-mono font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                                {req.name || req.url.split('/').pop() || req.url}
                              </span>
                            </div>
                            <button
                              className="h-6 w-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-all shrink-0"
                              onClick={(e) => { e.stopPropagation(); deleteRequest(col.id, req.id); }}
                            >
                              <Trash className="h-3 w-3" />
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </TabsContent>

        <TabsContent value="history" className="flex-1 overflow-y-auto p-3 m-0 space-y-2">
          <AnimatePresence>
            {history.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-mono tracking-wider text-muted-foreground p-6 text-center border border-dashed border-border rounded-md bg-muted/5 mt-2">
                Log is empty
              </motion.div>
            )}
            {history.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="flex flex-col gap-1.5 p-2.5 bg-card border border-border rounded-md hover:border-primary/50 cursor-pointer text-xs transition-colors group font-mono"
                onClick={() => loadRequest(entry.request)}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className={`text-[9px] px-1 py-0.5 rounded-sm font-semibold tracking-widest ${methodColorClass(entry.request.method)} bg-muted/20 border border-border/50`}>
                    {entry.request.method}
                  </span>
                  <span className="truncate text-foreground font-semibold group-hover:text-primary transition-colors">{entry.request.url}</span>
                </div>
                <div className="flex items-center justify-between text-[9px] text-muted-foreground uppercase font-semibold tracking-widest pt-1.5 border-t border-border/30 mt-0.5">
                  <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  <div className="flex gap-3">
                    <span className={entry.response.status < 400 ? 'text-primary' : 'text-destructive'}>
                      {entry.response.status}
                    </span>
                    <span>{entry.response.timeMs}MS</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </TabsContent>

        <TabsContent value="env" className="flex-1 flex flex-col m-0 p-4 min-h-0 space-y-6">
          <div className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground flex items-center justify-between">
              <span>Environment Target</span>
              <Globe className="h-3.5 w-3.5" />
            </div>
            <select
              className="w-full h-10 bg-muted/10 border border-border rounded-md text-xs px-3 text-foreground focus:outline-none focus:border-primary font-mono font-semibold tracking-wider cursor-pointer appearance-none"
              value={activeEnvId || ""}
              onChange={e => setActiveEnvId(e.target.value || null)}
            >
              <option value="">-- DEFAULT SCOPE --</option>
              {environments.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground flex items-center justify-between pt-4 border-t border-border">
              <span>Configurations</span>
              <button
                onClick={addEnv}
                className="h-6 w-6 rounded-md flex items-center justify-center bg-foreground text-background hover:bg-primary hover:text-black transition-colors"
                title="New Environment"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            
            {environments.map(env => (
              <div key={env.id} className="border border-border rounded-md overflow-hidden text-sm bg-card font-mono">
                <div className="bg-muted/10 p-1.5 flex items-center justify-between border-b border-border">
                  <Input
                    value={env.name}
                    onChange={e => updateEnvName(env.id, e.target.value)}
                    className="h-7 text-xs w-[140px] bg-transparent border-none shadow-none px-2 font-semibold uppercase tracking-wider focus-visible:ring-0 focus-visible:bg-background rounded-md"
                  />
                  <button
                    className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
                    onClick={() => deleteEnv(env.id)}
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="p-2 space-y-2 bg-background">
                  {env.variables.map((v, i) => (
                    <div key={v.id} className="flex gap-1.5 group">
                      <Input
                        placeholder="KEY"
                        value={v.key}
                        onChange={e => {
                          const newVars = [...env.variables];
                          newVars[i].key = e.target.value;
                          setEnvironments(environments.map(en => en.id === env.id ? { ...en, variables: newVars } : en));
                        }}
                        className="h-8 text-xs flex-1 font-semibold font-mono tracking-wider bg-muted/5 border border-border focus-visible:ring-0 focus-visible:border-primary rounded-md"
                      />
                      <Input
                        placeholder="VALUE"
                        value={v.value}
                        onChange={e => {
                          const newVars = [...env.variables];
                          newVars[i].value = e.target.value;
                          setEnvironments(environments.map(en => en.id === env.id ? { ...en, variables: newVars } : en));
                        }}
                        className="h-8 text-xs flex-1 font-semibold font-mono bg-muted/5 border border-border focus-visible:ring-0 focus-visible:border-primary rounded-md"
                      />
                      <button
                        className="h-8 w-8 rounded-md shrink-0 flex items-center justify-center text-muted-foreground opacity-50 group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground transition-colors border border-border"
                        onClick={() => {
                          const newVars = env.variables.filter((_, idx) => idx !== i);
                          setEnvironments(environments.map(en => en.id === env.id ? { ...en, variables: newVars } : en));
                        }}
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    className="w-full h-8 rounded-md text-[9px] uppercase tracking-widest font-semibold border border-dashed border-border bg-muted/5 text-muted-foreground hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-1.5 mt-2"
                    onClick={() => {
                      const newVars = [...env.variables, { id: generateId(), key: "", value: "" }];
                      setEnvironments(environments.map(en => en.id === env.id ? { ...en, variables: newVars } : en));
                    }}
                  >
                    <Plus className="h-3 w-3" /> Add Variable
                  </button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
