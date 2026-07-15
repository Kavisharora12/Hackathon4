import { Sidebar } from "./Sidebar";
import { RequestPane } from "./RequestPane";
import { ResponsePane } from "./ResponsePane";
import { WsPane } from "./WsPane";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { useStore } from "@/lib/store";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

function isWsUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith("ws://") || trimmed.startsWith("wss://");
}

export function MainWorkspace() {
  const { activeRequest, setActiveRequest } = useStore();
  const wsMode = isWsUrl(activeRequest.url);

  const switchToHttp = () => {
    if (wsMode)
      setActiveRequest({ ...activeRequest, url: activeRequest.url.replace(/^wss?:\/\//i, "https://") });
  };

  const switchToWs = () => {
    if (!wsMode)
      setActiveRequest({ ...activeRequest, url: activeRequest.url.replace(/^https?:\/\//i, "wss://") });
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-background text-foreground overflow-hidden font-sans">
      
      {/* Compact Status Line */}
      <div className="w-full bg-black/40 border-b border-border py-1 px-4 flex items-center justify-between text-[10px] font-mono font-semibold tracking-widest text-muted-foreground uppercase z-40 relative">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-primary">Workspace Online</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span>{wsMode ? "WebSocket Mode" : "HTTP Mode"}</span>
          <span className="opacity-40">/</span>
          <span>Local execution</span>
        </div>
      </div>

      {/* Header */}
      <header className="shrink-0 h-14 flex items-center justify-between px-4 border-b border-border bg-card relative z-30">
        {/* Left */}
        <Link href="/" className="flex items-center gap-3 group cursor-pointer">
          <div className="w-6 h-6 bg-primary flex items-center justify-center shrink-0">
            <span className="text-[10px] font-bold tracking-tighter text-black uppercase">{wsMode ? "WS" : "API"}</span>
          </div>
          <div className="flex flex-col -gap-1">
            <span className="text-sm font-bold uppercase tracking-tight text-foreground leading-none group-hover:text-primary transition-colors duration-150 select-none italic">
              Tester
            </span>
            <span className="flex items-center gap-1 text-[9px] font-mono font-semibold uppercase tracking-widest text-muted-foreground group-hover:text-muted-foreground transition-colors duration-150 mt-0.5">
              <ArrowLeft className="h-2.5 w-2.5" /> Return
            </span>
          </div>
        </Link>

        {/* Center - Mode Switcher */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center bg-muted/20 border border-border p-1 rounded-md">
          <button
            onClick={switchToHttp}
            className={`px-6 py-1 text-xs font-semibold uppercase tracking-wider transition-all duration-200 rounded-sm ${
              !wsMode
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            HTTP
          </button>
          <button
            onClick={switchToWs}
            className={`px-6 py-1 text-xs font-semibold uppercase tracking-wider transition-all duration-200 rounded-sm ${
              wsMode
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            WebSocket
          </button>
        </div>

        {/* Right */}
        <div className="w-[120px] flex justify-end">
          <div className="flex gap-1.5">
             <div className="h-1.5 w-1.5 rounded-full bg-border" />
             <div className="h-1.5 w-1.5 rounded-full bg-border" />
             <div className="h-1.5 w-1.5 rounded-full bg-border" />
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={20} minSize={15} maxSize={30} className="z-10 bg-background flex flex-col border-r border-border">
            <Sidebar />
          </Panel>

          <PanelResizeHandle className="w-[1px] bg-border hover:bg-primary transition-colors z-20 cursor-col-resize relative group">
            <div className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-primary/20 transition-colors" />
          </PanelResizeHandle>

          <Panel defaultSize={80} minSize={50} className="flex flex-col bg-background">
            {wsMode ? (
              <WsPane />
            ) : (
              <PanelGroup direction="horizontal">
                <Panel defaultSize={50} minSize={30} className="flex flex-col">
                  <RequestPane />
                </Panel>
                <PanelResizeHandle className="w-[1px] bg-border hover:bg-primary transition-colors z-20 cursor-col-resize relative group">
                  <div className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-primary/20 transition-colors" />
                </PanelResizeHandle>
                <Panel defaultSize={50} minSize={30} className="flex flex-col border-l border-border">
                  <ResponsePane />
                </Panel>
              </PanelGroup>
            )}
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}
