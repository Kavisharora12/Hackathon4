import { useState } from "react";
import { useStore } from "@/lib/store";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { highlightJSON } from "@/lib/syntax-highlight";
import { Copy, Check, Globe, Pin, PinOff, Terminal, CheckCircle, XCircle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

// ─── Simple line-diff ───────────────────────────────────────────────────────

type DiffLine = { type: "equal" | "add" | "remove"; line: string };

// Classic LCS (longest common subsequence) line diff — the same idea `diff`
// and `git diff` are built on, just line-granular instead of char-granular.
// dp[i][j] = length of the longest run of matching lines between the first
// i lines of `a` and the first j lines of `b`. Walking the table backwards
// from dp[m][n] reconstructs which lines were kept, added, or removed.
function computeLineDiff(a: string, b: string): DiffLine[] {
  const la = a.split("\n");
  const lb = b.split("\n");
  const m = la.length;
  const n = lb.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = la[i - 1] === lb[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  // Walk back from the bottom-right corner: a match moves diagonally, and
  // where lines differ we step toward whichever neighbor cell has the
  // longer common subsequence, taking that side's line as an add/remove.
  const result: DiffLine[] = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && la[i - 1] === lb[j - 1]) {
      result.unshift({ type: "equal", line: la[i - 1] });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: "add", line: lb[j - 1] });
      j--;
    } else {
      result.unshift({ type: "remove", line: la[i - 1] });
      i--;
    }
  }
  return result;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function ResponsePane() {
  const { activeResponse, pinnedResponse, setPinnedResponse, lastScriptResult } = useStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!activeResponse) return;
    navigator.clipboard.writeText(activeResponse.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePin = () => {
    if (!activeResponse) return;
    setPinnedResponse(activeResponse);
  };

  const handleUnpin = () => setPinnedResponse(null);

  const scriptBadge = (() => {
    if (!lastScriptResult) return null;
    const all = [
      ...(lastScriptResult.pre?.tests ?? []),
      ...(lastScriptResult.post?.tests ?? []),
    ];
    if (all.length === 0) return null;
    const failed = all.filter((t) => !t.passed).length;
    return failed === 0 ? "pass" : "fail";
  })();

  if (!activeResponse) {
    return (
      <div className="flex flex-col h-full bg-background items-center justify-center text-muted-foreground gap-4 relative overflow-hidden font-sans">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "backOut" }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="text-[10vw] font-bold italic tracking-tighter opacity-[0.02] uppercase select-none leading-none whitespace-nowrap text-foreground">
            AWAITING
          </div>
        </motion.div>
        
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="w-16 h-16 border border-border rounded-md flex items-center justify-center bg-card">
            <Globe className="h-8 w-8 text-border" />
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-sm font-semibold uppercase tracking-widest text-foreground">Awaiting Payload</p>
            <p className="text-[10px] font-mono tracking-widest text-muted-foreground/80 max-w-xs text-center leading-relaxed">
              Target acquired. Configure request parameters and initiate execution.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const statusColor =
    activeResponse.status < 300
      ? "text-green-500"
      : activeResponse.status < 400
        ? "text-primary"
        : "text-destructive";

  const isJson =
    activeResponse.headers?.["content-type"]?.includes("json") ||
    (activeResponse.body &&
      (activeResponse.body.trim().startsWith("{") || activeResponse.body.trim().startsWith("[")));

  const diffLines = pinnedResponse
    ? computeLineDiff(pinnedResponse.body, activeResponse.body)
    : null;
  const diffStats = diffLines
    ? {
        added: diffLines.filter((l) => l.type === "add").length,
        removed: diffLines.filter((l) => l.type === "remove").length,
      }
    : null;

  const tabs = [
    { value: "body", label: "Body" },
    { value: "headers", label: "Headers", count: Object.keys(activeResponse.headers || {}).length },
    ...(pinnedResponse ? [{ value: "diff", label: "Diff" }] : []),
    { value: "scripts", label: "Scripts", badge: scriptBadge },
  ];

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden font-sans">
      {/* Status bar */}
      <div className="h-14 px-4 border-b border-border flex items-center gap-5 shrink-0 bg-muted/5 font-mono">
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Status</span>
          <div className="flex items-baseline gap-1.5">
            <span className={`font-semibold text-xl tracking-tight leading-none ${statusColor}`}>
              {activeResponse.status}
            </span>
            <span className={`text-[10px] font-semibold uppercase tracking-widest ${statusColor} opacity-80`}>
              {activeResponse.statusText}
            </span>
          </div>
        </div>
        
        <div className="w-px h-6 bg-border" />
        
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Time</span>
          <span className="font-semibold text-sm tabular-nums text-foreground tracking-tight">{activeResponse.timeMs}<span className="text-[9px] text-muted-foreground ml-0.5">MS</span></span>
        </div>
        
        <div className="w-px h-6 bg-border" />
        
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Size</span>
          <span className="font-semibold text-sm tabular-nums text-foreground tracking-tight">{(activeResponse.sizeBytes / 1024).toFixed(2)}<span className="text-[9px] text-muted-foreground ml-0.5">KB</span></span>
        </div>
        
        {/* Pin controls */}
        <div className="ml-auto flex items-center">
          {pinnedResponse ? (
            <button
              className="flex items-center justify-center gap-1.5 h-7 px-3 rounded-md text-[10px] font-semibold uppercase tracking-widest bg-primary text-black hover:bg-foreground hover:text-background transition-colors"
              onClick={handleUnpin}
              title="Unpin response"
            >
              <PinOff className="h-3 w-3" />
              Unpin
            </button>
          ) : (
            <button
              className="flex items-center justify-center gap-1.5 h-7 px-3 rounded-md text-[10px] font-semibold uppercase tracking-widest bg-background text-foreground hover:bg-muted/50 transition-colors border border-border"
              onClick={handlePin}
              title="Pin this response for diffing"
            >
              <Pin className="h-3 w-3" />
              Pin
            </button>
          )}
        </div>
      </div>

      {/* Pinned-response notice */}
      <AnimatePresence>
        {pinnedResponse && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-4 py-1.5 bg-primary/20 font-mono flex items-center gap-2 border-b border-border">
              <Pin className="h-3 w-3 text-primary shrink-0" />
              <span className="text-[10px] text-primary font-semibold uppercase tracking-widest">
                Pinned: {pinnedResponse.status} {pinnedResponse.statusText}
              </span>
              {diffStats && (
                <div className="ml-auto flex items-center gap-3 text-[10px] font-semibold bg-background/50 rounded-md px-2 py-0.5 border border-border/50">
                  <span className="text-green-500">+{diffStats.added}</span>
                  <span className="text-destructive">−{diffStats.removed}</span>
                  <span className="text-muted-foreground tracking-widest">LINES</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex-1 flex flex-col min-h-0 bg-background">
        <Tabs defaultValue="body" className="flex-1 flex flex-col min-h-0">
          <div className="px-3 border-b border-border shrink-0 flex items-center justify-between bg-muted/5">
            <TabsList className="bg-transparent gap-4 h-10 p-0 w-full justify-start overflow-x-auto no-scrollbar">
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-foreground text-muted-foreground hover:text-foreground px-1 text-[11px] font-semibold uppercase tracking-wider h-full gap-2 transition-colors"
                >
                  {tab.label}
                  {"count" in tab && tab.count != null && (
                    <span className="text-[9px] bg-muted/50 px-1.5 py-0.5 rounded-md font-mono font-semibold text-muted-foreground tabular-nums leading-none">
                      {tab.count}
                    </span>
                  )}
                  {"badge" in tab && tab.badge === "pass" && (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  )}
                  {"badge" in tab && tab.badge === "fail" && (
                    <XCircle className="h-3 w-3 text-destructive" />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>

            <button
              className="flex items-center justify-center gap-1.5 h-7 px-3 rounded-md text-[10px] font-semibold uppercase tracking-widest bg-background text-muted-foreground hover:text-foreground transition-colors border border-border"
              onClick={handleCopy}
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="flex-1 overflow-auto bg-card">
            {/* Body */}
            <TabsContent value="body" className="m-0 h-full p-4 focus:outline-none">
              <pre className="text-xs font-mono whitespace-pre-wrap break-all selection:bg-primary/30 leading-relaxed p-4 bg-muted/5 border border-border rounded-md min-h-full">
                {isJson ? (
                  <code dangerouslySetInnerHTML={{ __html: highlightJSON(activeResponse.body) }} />
                ) : (
                  <code>{activeResponse.body}</code>
                )}
              </pre>
            </TabsContent>

            {/* Headers */}
            <TabsContent value="headers" className="m-0 h-full p-4 focus:outline-none">
              <div className="border border-border rounded-md bg-muted/5 overflow-hidden">
                {Object.entries(activeResponse.headers || {}).map(([key, val]) => (
                  <div key={key} className="flex font-mono text-xs border-b border-border last:border-0 group hover:bg-muted/10 transition-colors">
                    <div className="w-1/3 font-semibold text-muted-foreground shrink-0 border-r border-border p-2.5 flex items-center bg-muted/5 tracking-wider group-hover:text-foreground transition-colors">{key}</div>
                    <div className="w-2/3 break-all text-foreground p-2.5 flex items-center">{val as string}</div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Diff */}
            {pinnedResponse && (
              <TabsContent value="diff" className="m-0 h-full focus:outline-none p-4">
                {diffLines && diffLines.length > 0 ? (
                  <div className="font-mono text-xs border border-border rounded-md bg-background overflow-hidden">
                    {/* Diff legend */}
                    <div className="sticky top-0 bg-muted/5 border-b border-border px-4 py-2 flex items-center gap-6 text-[9px] font-semibold uppercase tracking-widest">
                      <span className="text-primary flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-primary"></div> Pinned (A)</span>
                      <span className="text-blue-500 flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> Current (B)</span>
                    </div>
                    <div className="p-3 space-y-px">
                      {diffLines.map((line, i) => (
                        <div
                          key={i}
                          className={`flex items-start px-2 py-1 leading-relaxed whitespace-pre-wrap break-all rounded-sm ${
                            line.type === "add"
                              ? "bg-blue-500/10 text-blue-500 border-l-2 border-blue-500"
                              : line.type === "remove"
                                ? "bg-primary/10 text-primary border-l-2 border-primary"
                                : "text-muted-foreground border-l-2 border-transparent"
                          }`}
                        >
                          <span className="w-5 shrink-0 select-none opacity-50 text-right mr-3 font-semibold">
                            {line.type === "add" ? "+" : line.type === "remove" ? "−" : " "}
                          </span>
                          <span className="flex-1">{line.line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground font-mono">
                    <div className="w-12 h-12 border border-primary/50 rounded-md flex items-center justify-center bg-primary/10">
                      <CheckCircle className="h-6 w-6 text-primary" />
                    </div>
                    <p className="text-[10px] uppercase tracking-widest font-semibold text-foreground">Identical Signatures</p>
                  </div>
                )}
              </TabsContent>
            )}

            {/* Scripts */}
            <TabsContent value="scripts" className="m-0 h-full p-4 focus:outline-none space-y-6 overflow-y-auto">
              {!lastScriptResult ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground font-mono min-h-[300px]">
                  <div className="w-12 h-12 border border-border rounded-md flex items-center justify-center bg-muted/5">
                    <Terminal className="h-6 w-6 text-border" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-foreground">No Execution Output</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Tests */}
                  {[...(lastScriptResult.pre?.tests ?? []), ...(lastScriptResult.post?.tests ?? [])].length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Test Results</div>
                      <div className="border border-border rounded-md bg-background overflow-hidden">
                        {[
                          ...((lastScriptResult.pre?.tests ?? []).map(t => ({ ...t, phase: "pre" }))),
                          ...((lastScriptResult.post?.tests ?? []).map(t => ({ ...t, phase: "post" }))),
                        ].map((test, i) => (
                          <div key={i} className="flex items-center gap-3 font-mono text-xs p-2.5 border-b border-border last:border-0 hover:bg-muted/5 transition-colors">
                            {test.passed
                              ? <div className="h-5 w-5 rounded-md bg-green-500/20 flex items-center justify-center shrink-0 text-green-500"><Check className="h-3 w-3" /></div>
                              : <div className="h-5 w-5 rounded-md bg-destructive/20 flex items-center justify-center shrink-0 text-destructive"><XCircle className="h-3 w-3" /></div>
                            }
                            <div className="flex-1">
                              <span className={`font-semibold tracking-wider ${test.passed ? "text-green-500" : "text-destructive"}`}>{test.name}</span>
                              {test.error && (
                                <p className="text-destructive/80 mt-1 bg-destructive/10 p-2 rounded-md text-[10px]">{test.error}</p>
                              )}
                            </div>
                            <span className="ml-auto text-[9px] font-semibold text-muted-foreground uppercase tracking-widest bg-muted/10 px-2 py-0.5 rounded-md">{test.phase}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Script errors */}
                  {[lastScriptResult.pre?.error, lastScriptResult.post?.error].filter(Boolean).map((err, i) => (
                    <div key={i} className="p-3 bg-destructive/10 text-destructive border border-destructive/30 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider">
                      CRITICAL FAILURE: {err}
                    </div>
                  ))}

                  {/* Console */}
                  {[...(lastScriptResult.pre?.logs ?? []), ...(lastScriptResult.post?.logs ?? [])].length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Console Output</div>
                      <div className="bg-background border border-border rounded-md font-mono text-[10px] overflow-hidden">
                        {[
                          ...((lastScriptResult.pre?.logs ?? []).map(l => ({ ...l, phase: "pre" }))),
                          ...((lastScriptResult.post?.logs ?? []).map(l => ({ ...l, phase: "post" }))),
                        ].map((log, i) => (
                          <div key={i} className={`flex items-start gap-3 p-2.5 border-b border-border last:border-0 hover:bg-muted/5 transition-colors ${log.level === "error" ? "text-destructive bg-destructive/5" : log.level === "warn" ? "text-primary bg-primary/5" : "text-foreground"}`}>
                            <span className="font-semibold text-muted-foreground uppercase tracking-widest w-10 shrink-0 pt-0.5">{log.phase}</span>
                            <span className="font-semibold uppercase tracking-widest w-10 shrink-0 pt-0.5">{log.level}</span>
                            <span className="whitespace-pre-wrap break-all flex-1">{log.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Env changes */}
                  {Object.keys({ ...(lastScriptResult.pre?.envChanges ?? {}), ...(lastScriptResult.post?.envChanges ?? {}) }).length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Environment Mutations</div>
                      <div className="bg-background border border-border rounded-md font-mono text-xs overflow-hidden">
                        {Object.entries({ ...(lastScriptResult.pre?.envChanges ?? {}), ...(lastScriptResult.post?.envChanges ?? {}) }).map(([key, val]) => (
                          <div key={key} className="flex gap-3 p-2.5 border-b border-border last:border-0 hover:bg-muted/5 transition-colors">
                            <span className="font-semibold text-muted-foreground tracking-widest w-1/3">{key}</span>
                            <span className="text-primary flex-1">← {val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nothing happened */}
                  {[...(lastScriptResult.pre?.tests ?? []), ...(lastScriptResult.post?.tests ?? [])].length === 0 &&
                    [...(lastScriptResult.pre?.logs ?? []), ...(lastScriptResult.post?.logs ?? [])].length === 0 &&
                    !lastScriptResult.pre?.error && !lastScriptResult.post?.error && 
                    Object.keys({ ...(lastScriptResult.pre?.envChanges ?? {}), ...(lastScriptResult.post?.envChanges ?? {}) }).length === 0 && (
                      <div className="p-4 text-center border border-dashed border-border rounded-md text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        Scripts executed without output.
                      </div>
                    )}
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
