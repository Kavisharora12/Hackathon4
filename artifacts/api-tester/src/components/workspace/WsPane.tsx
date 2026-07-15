import { useState, useRef, useEffect, useCallback } from "react";
import { useStore } from "@/lib/store";
import { Input, Textarea } from "@/components/ui/core";
import { generateId } from "@/lib/utils";
import { Plug, PlugZap, Send, Trash2, Circle } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// WebSocket testing mode, shown instead of RequestPane/ResponsePane when the
// URL scheme is ws(s). Talks directly to the target from the browser via the
// native WebSocket API — there's no server-side proxy involved here (unlike
// HTTP requests), since WebSocket isn't subject to the same CORS rules.
type WsStatus = "disconnected" | "connecting" | "connected" | "error";

interface WsMessage {
  id: string;
  direction: "sent" | "received" | "system";
  data: string;
  timestamp: number;
}

export function WsPane() {
  const { activeRequest, setActiveRequest, activeEnvId, environments } = useStore();

  const [status, setStatus] = useState<WsStatus>("disconnected");
  const [messages, setMessages] = useState<WsMessage[]>([]);
  const [sendInput, setSendInput] = useState("");
  const [protocols, setProtocols] = useState("");
  const wsRef = useRef<WebSocket | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  // Replaces {{VAR}} tokens in the URL with the active environment's values,
  // same convention as the HTTP request pane.
  const substitute = (str: string) => {
    if (!str || !activeEnvId) return str;
    const env = environments.find((e) => e.id === activeEnvId);
    if (!env) return str;
    let res = str;
    env.variables.forEach((v) => {
      if (v.key) res = res.replace(new RegExp(`{{${v.key}}}`, "g"), v.value);
    });
    return res;
  };

  const addMessage = useCallback((direction: WsMessage["direction"], data: string) => {
    setMessages((prev) => [
      ...prev,
      { id: generateId(), direction, data, timestamp: Date.now() },
    ]);
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  const connect = () => {
    // Close out any previous socket before opening a new one, so reconnects
    // don't leave a stale connection listening in the background.
    if (wsRef.current) {
      wsRef.current.close();
    }

    const url = substitute(activeRequest.url);
    setStatus("connecting");
    addMessage("system", `INITIATING HANDSHAKE -> ${url}`);

    try {
      const protos = protocols
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const ws = new WebSocket(url, protos.length > 0 ? protos : undefined);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("connected");
        addMessage("system", "CONNECTION ESTABLISHED");
      };

      ws.onmessage = (e) => {
        addMessage("received", typeof e.data === "string" ? e.data : "[BINARY PAYLOAD]");
      };

      ws.onerror = () => {
        setStatus("error");
        addMessage("system", "HANDSHAKE FAILED / ERROR OCCURRED");
      };

      ws.onclose = (e) => {
        setStatus("disconnected");
        addMessage(
          "system",
          `CONNECTION TERMINATED [CODE: ${e.code}${e.reason ? ` / REASON: ${e.reason}` : ""}]`
        );
        wsRef.current = null;
      };
    } catch (e: unknown) {
      setStatus("error");
      addMessage("system", `INITIALIZATION FATAL: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const disconnect = () => {
    wsRef.current?.close(1000, "User disconnected");
    wsRef.current = null;
  };

  const sendMessage = () => {
    if (!sendInput.trim() || !wsRef.current || status !== "connected") return;
    wsRef.current.send(sendInput);
    addMessage("sent", sendInput);
    setSendInput("");
  };

  const clearLog = () => setMessages([]);

  const statusDot: Record<WsStatus, string> = {
    disconnected: "text-muted-foreground",
    connecting: "text-primary animate-pulse",
    connected: "text-green-500",
    error: "text-destructive",
  };

  const statusLabel: Record<WsStatus, string> = {
    disconnected: "Offline",
    connecting: "Negotiating",
    connected: "Online",
    error: "Fault",
  };

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden font-sans">
      {/* URL bar + connect controls */}
      <div className="p-3 border-b border-border flex items-stretch gap-2 shrink-0 bg-background">
        <div className="flex items-center px-3 text-xs font-semibold font-mono tracking-widest border border-border rounded-md bg-muted/10">
          WS
        </div>

        <Input
          value={activeRequest.url}
          onChange={(e) =>
            setActiveRequest({ ...activeRequest, url: e.target.value })
          }
          placeholder="ws://echo.websocket.org"
          className="font-mono font-semibold text-sm h-10 border border-border rounded-md bg-muted/5 focus-visible:ring-0 focus-visible:border-primary placeholder:text-muted-foreground/30 flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter" && status === "disconnected") connect();
          }}
        />

        {status === "connected" ? (
          <button
            className="h-10 px-6 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 bg-destructive text-destructive-foreground transition-all hover:bg-destructive/90 min-w-[120px]"
            onClick={disconnect}
          >
            Abort
            <PlugZap className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            className="h-10 px-6 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-black hover:bg-white hover:text-black min-w-[120px]"
            onClick={connect}
            disabled={status === "connecting" || !activeRequest.url}
          >
            {status === "connecting" ? "···" : "Connect"}
            <Plug className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Status bar */}
      <div className="h-10 px-4 border-b border-border flex items-center gap-4 shrink-0 bg-muted/5 font-mono">
        <div className="flex items-center gap-2">
          <Circle className={`h-2 w-2 fill-current ${statusDot[status]}`} />
          <span className="text-[9px] font-semibold uppercase tracking-widest text-foreground">
            {statusLabel[status]}
          </span>
        </div>
        <div className="w-px h-4 bg-border" />
        <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground flex gap-4">
          <span><strong className="text-foreground">{messages.filter((m) => m.direction === "received").length}</strong> RECV</span>
          <span><strong className="text-foreground">{messages.filter((m) => m.direction === "sent").length}</strong> SENT</span>
        </span>
        <button
          className="ml-auto flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md bg-muted/10 hover:bg-muted/30 border border-border"
          onClick={clearLog}
        >
          <Trash2 className="h-3 w-3" />
          Flush
        </button>
      </div>

      {/* Main area: message log + compose */}
      <div className="flex-1 flex flex-col min-h-0 bg-card">
        <Tabs defaultValue="log" className="flex-1 flex flex-col min-h-0">
          <div className="px-3 border-b border-border shrink-0 bg-muted/5">
            <TabsList className="bg-transparent gap-4 h-10 p-0 w-full justify-start overflow-x-auto no-scrollbar">
              {[
                { value: "log", label: "Stream" },
                { value: "config", label: "Protocol Config" },
              ].map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-foreground text-muted-foreground hover:text-foreground px-1 text-[11px] font-semibold uppercase tracking-wider h-full transition-colors"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="log" className="m-0 flex-1 flex flex-col min-h-0 focus:outline-none">
            {/* Scrollable log */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs bg-background">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground opacity-50 font-sans">
                  <Plug className="h-8 w-8" />
                  <p className="text-[10px] uppercase tracking-widest font-semibold">Awaiting Connection</p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex gap-3 p-2.5 rounded-md border group font-semibold ${
                      m.direction === "system" ? "bg-muted/5 border-border/50 text-muted-foreground" : 
                      m.direction === "sent" ? "bg-primary/5 border-primary/20 text-primary-foreground" : 
                      "bg-green-500/5 border-green-500/20 text-green-500"
                    }`}
                  >
                    <span className="text-[9px] tracking-widest opacity-50 tabular-nums shrink-0 mt-0.5">
                      {new Date(m.timestamp).toLocaleTimeString("en", {
                        hour12: false,
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                    <span
                      className={`shrink-0 text-[9px] font-semibold uppercase tracking-widest w-16 text-right border-r border-border/30 pr-3 ${
                        m.direction === "sent"
                          ? "text-primary"
                          : m.direction === "received"
                          ? "text-green-500"
                          : "text-foreground"
                      }`}
                    >
                      {m.direction === "sent" ? "SENT ▲" : m.direction === "received" ? "RECV ▼" : "SYS ─"}
                    </span>
                    <span className={`flex-1 whitespace-pre-wrap break-all leading-relaxed ${m.direction === 'system' ? 'text-muted-foreground' : 'text-foreground'}`}>
                      {m.data}
                    </span>
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>

            {/* Send input */}
            <div className="border-t border-border p-4 flex gap-3 shrink-0 bg-muted/5">
              <Textarea
                value={sendInput}
                onChange={(e) => setSendInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={
                  status === "connected"
                    ? 'TYPE PAYLOAD... [ENTER TO TRANSMIT]'
                    : "CONNECTION REQUIRED"
                }
                disabled={status !== "connected"}
                className="flex-1 resize-none font-mono font-semibold text-sm bg-background border border-border rounded-md focus-visible:ring-0 focus-visible:border-primary p-3 min-h-[60px] max-h-[160px]"
                spellCheck={false}
              />
              <button
                className="w-16 rounded-md flex flex-col items-center justify-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0 bg-primary text-black hover:bg-white"
                onClick={sendMessage}
                disabled={status !== "connected" || !sendInput.trim()}
              >
                <Send className="h-4 w-4" />
                <span>TX</span>
              </button>
            </div>
          </TabsContent>

          <TabsContent value="config" className="m-0 flex-1 overflow-y-auto p-5 focus:outline-none bg-background">
            <div className="max-w-xl space-y-6">
              <div className="space-y-2 bg-card border border-border rounded-md p-4 shadow-sm">
                <label className="text-[10px] font-semibold uppercase tracking-widest text-foreground">
                  Subprotocols
                </label>
                <Input
                  value={protocols}
                  onChange={(e) => setProtocols(e.target.value)}
                  placeholder="chat, json (comma-separated)"
                  className="text-xs font-mono font-semibold border border-border bg-muted/5 h-9 rounded-md focus-visible:ring-0 focus-visible:border-primary"
                />
                <p className="text-[10px] font-mono tracking-widest text-muted-foreground leading-relaxed pt-1">
                  Optional WebSocket subprotocol(s) to negotiate with the server during handshake.
                </p>
              </div>

              <div className="p-4 bg-primary/10 border border-primary/30 rounded-md font-mono text-xs text-primary leading-relaxed space-y-1.5">
                <p className="font-semibold uppercase tracking-widest">WARNING: Browser Sandbox</p>
                <p className="text-muted-foreground">
                  The native WebSocket API strictly prohibits custom HTTP headers. 
                  To authenticate, inject tokens into the URI 
                  (e.g. <code className="bg-primary/20 px-1 border border-primary/30 rounded-md text-primary">?token=...</code>) 
                  or leverage subprotocol negotiation.
                </p>
              </div>

              <div className="space-y-3 bg-card border border-border rounded-md p-4 shadow-sm">
                <label className="text-[10px] font-semibold uppercase tracking-widest text-foreground flex items-center justify-between">
                  <span>Inert HTTP Headers</span>
                  <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded-md font-mono">READ-ONLY</span>
                </label>
                <p className="text-[10px] font-mono tracking-widest text-muted-foreground leading-relaxed border-b border-border pb-3">
                  These headers exist in the HTTP configuration but will be ignored during WS transmission.
                </p>
                <div className="space-y-1.5 font-mono text-xs pt-2">
                  {activeRequest.headers.filter((h) => h.enabled && h.key).map((h) => (
                    <div key={h.id} className="flex gap-3 p-2 bg-muted/5 border border-border rounded-md opacity-60">
                      <span className="text-muted-foreground w-1/3 shrink-0 font-semibold tracking-wider">{h.key}</span>
                      <span className="text-foreground font-semibold truncate">{h.value}</span>
                    </div>
                  ))}
                  {activeRequest.headers.filter((h) => h.enabled && h.key).length === 0 && (
                    <span className="text-muted-foreground text-[10px] font-semibold tracking-widest uppercase">No inherited headers</span>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
