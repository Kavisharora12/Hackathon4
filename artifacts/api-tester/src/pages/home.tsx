import React, { useRef } from 'react';
import { Link } from 'wouter';
import { motion, useScroll } from 'framer-motion';
import { Terminal, Lock, Globe, Server, Activity, ArrowRight, FolderTree, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { HeroNetwork } from '@/components/landing/HeroNetwork';

// Note: "Collections" here means a named group of saved requests kept in the
// browser's localStorage — there is no database or server-side storage
// anywhere in this app (see README "Architecture decisions").
const features = [
  {
    title: "Collections",
    desc: "Group related endpoints. Export them. Share them. Don't lose your work when the browser crashes.",
    icon: <FolderTree className="w-8 h-8" />
  },
  {
    title: "Environments",
    desc: "Stop hardcoding localhost:3000. Switch between staging and prod variables instantly.",
    icon: <Globe className="w-8 h-8" />
  },
  {
    title: "Request History",
    desc: "Every payload is logged. Because we both know you forgot what you sent 5 minutes ago.",
    icon: <Activity className="w-8 h-8" />
  },
  {
    title: "Proxy Bypass",
    desc: "Hit local endpoints directly without dealing with CORS nightmares. The proxy just works.",
    icon: <Server className="w-8 h-8" />
  },
  {
    title: "Auth Built-in",
    desc: "Bearer, Basic, API Keys. We handle the Authorization headers so you don't have to base64 encode manually.",
    icon: <Lock className="w-8 h-8" />
  },
  {
    title: "Keyboard First",
    desc: "Mouse? Who uses a mouse. Navigate, send, and inspect without leaving the home row.",
    icon: <Terminal className="w-8 h-8" />
  }
];

export default function HomePage() {
  const { theme, setTheme } = useTheme();
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: timelineProgress } = useScroll({
    target: timelineRef,
    offset: ["start center", "end center"]
  });

  return (
    <div className="min-h-[100dvh] bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-black font-sans">
      
      {/* COMPACT STATUS LINE */}
      <div className="w-full bg-black/40 border-b border-border py-1.5 px-4 flex items-center justify-between text-[10px] font-mono font-semibold tracking-widest text-muted-foreground uppercase z-50 relative">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-primary">System Online</span>
          </div>
          <span className="opacity-40">/</span>
          <span>Zero Telemetry</span>
        </div>
        <div className="hidden sm:flex items-center gap-4">
          <span>Local Proxy: Ready</span>
          <span className="opacity-40">/</span>
          <span>Latency: &lt;1ms</span>
        </div>
      </div>

      {/* FLOATING PILL NAV */}
      <header className="fixed top-12 left-0 w-full z-50 flex items-center justify-center px-4 pointer-events-none">
        <nav
          className="pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-md border shadow-xl shadow-black/40 bg-background/80 backdrop-blur-xl"
          style={{ borderColor: "hsl(var(--border))" }}
        >
          {/* Logo */}
          <a href="#hero" className="flex items-center gap-2.5 pl-3 pr-4 mr-2 group">
            <div className="w-2 h-2 bg-primary group-hover:shadow-[0_0_8px_hsl(var(--primary))] transition-all" />
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-foreground select-none group-hover:text-primary transition-colors duration-150">
              API Tester
            </span>
          </a>

          {/* Divider */}
          <div className="w-px h-4 bg-border mx-2 shrink-0" />

          {/* Nav links */}
          <a href="#hero"
            className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md bg-foreground text-background transition-all duration-150">
            Root
          </a>
          <a href="#features"
            className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors duration-150">
            Specs
          </a>
          <a href="#flow"
            className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors duration-150">
            Flow
          </a>

          {/* Divider */}
          <div className="w-px h-4 bg-border mx-2 shrink-0" />

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors duration-150"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Divider */}
          <div className="w-px h-4 bg-border mx-2 shrink-0" />

          {/* CTA */}
          <Link
            href="/workspace"
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-md border border-primary/30 text-primary hover:bg-primary hover:text-black transition-all duration-150 ml-1"
          >
            Launch <ArrowRight className="w-3 h-3" />
          </Link>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section id="hero" className="relative pt-32 pb-20 md:pt-40 md:pb-32 px-6 min-h-[90vh] flex flex-col items-center justify-center overflow-hidden">

        {/* Ambient glow blobs — slow drifting amber/accent light, like a scanning radar sweep */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <motion.div
            className="absolute w-[600px] h-[600px] rounded-full bg-primary/25 blur-[120px]"
            style={{ top: '-15%', left: '-10%' }}
            animate={{ x: [0, 80, -20, 0], y: [0, 40, -30, 0], scale: [1, 1.15, 0.95, 1] }}
            transition={{ repeat: Infinity, duration: 22, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute w-[500px] h-[500px] rounded-full bg-method-put/15 blur-[110px]"
            style={{ bottom: '-20%', right: '-5%' }}
            animate={{ x: [0, -60, 30, 0], y: [0, -50, 20, 0], scale: [1, 0.9, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 26, ease: 'easeInOut', delay: 2 }}
          />
        </div>

        {/* Background Grid — slowly pans to feel alive */}
        <div className="absolute inset-0 pointer-events-none opacity-20 animate-grid-pan"
             style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        {/* Scanning sweep line */}
        <motion.div
          className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent pointer-events-none z-0"
          animate={{ top: ['0%', '100%'] }}
          transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
        />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center relative z-10">
          
          <motion.div className="flex flex-col items-start text-left order-2 lg:order-1">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/30 border border-border mb-8 font-mono text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Live Network Testing Environment
              </div>
              
              <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-[7.5rem] leading-[0.85] font-bold italic uppercase tracking-tighter text-foreground mb-6">
                Interact <br />
                <span className="text-transparent bg-clip-text text-border" style={{ WebkitTextStroke: '1px hsl(var(--foreground))' }}>With The</span><br />
                <span className="text-primary">Network.</span>
              </h1>
            </motion.div>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl text-muted-foreground text-base md:text-lg font-medium leading-relaxed mb-10"
            >
              A dense, high-performance workspace for constructing HTTP requests and WebSocket streams. Designed for speed, raw protocol access, and relentless testing.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto font-sans"
            >
              <Link href="/workspace" className="h-14 px-8 bg-primary text-black font-semibold text-lg uppercase tracking-wider flex items-center justify-center hover:bg-white hover:text-black transition-colors w-full sm:w-auto rounded-md gap-2 group">
                Enter Workspace <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#features" className="h-14 px-6 border border-border bg-background/50 backdrop-blur text-foreground font-semibold text-lg uppercase tracking-wider flex items-center justify-center hover:bg-muted transition-colors w-full sm:w-auto gap-2 rounded-md">
                Capabilities
              </a>
            </motion.div>
          </motion.div>

          <motion.div 
            className="order-1 lg:order-2 flex justify-center lg:justify-end w-full"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <HeroNetwork />
          </motion.div>

        </div>
      </section>

      {/* MARQUEE BANNER */}
      <div className="w-full border-y border-border bg-black/20 overflow-hidden py-4 flex whitespace-nowrap relative select-none font-mono">
        <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-background via-transparent to-background"></div>
        <div className="animate-marquee flex gap-8 items-center min-w-full">
          {[...Array(6)].map((_, i) => (
             <span key={i} className="text-sm font-semibold tracking-wider text-muted-foreground flex items-center gap-8 shrink-0">
               <span className="flex items-center gap-2"><span className="text-method-get">GET</span> /api/v1/users</span>
               <span className="text-border">✦</span>
               <span className="flex items-center gap-2"><span className="text-method-post">POST</span> /auth/login</span>
               <span className="text-border">✦</span>
               <span className="flex items-center gap-2"><span className="text-method-patch">PATCH</span> /settings/profile</span>
               <span className="text-border">✦</span>
               <span className="flex items-center gap-2"><span className="text-primary">WS</span> /realtime/feed</span>
               <span className="text-border">✦</span>
               <span className="flex items-center gap-2"><span className="text-method-delete">DELETE</span> /cache/flush</span>
               <span className="text-border">✦</span>
             </span>
          ))}
        </div>
      </div>

      {/* FEATURES GRID */}
      <section id="features" className="py-24 px-6 border-b border-border bg-background relative z-20">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            className="mb-16"
          >
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/30 border border-border mb-6 font-mono text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
              System Specifications
            </div>
            <h2 className="text-5xl md:text-7xl font-bold italic uppercase tracking-tighter mb-4 leading-none">
              Core <span className="text-primary">Modules.</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.05, duration: 0.4 }}
                className="bg-muted/10 border border-border rounded-md flex flex-col items-start p-8 hover:bg-muted/30 hover:border-primary/50 transition-colors duration-300 group"
              >
                <div className="text-primary mb-6 group-hover:scale-110 transition-transform duration-300 origin-left">
                  {f.icon}
                </div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-3">{f.title}</h3>
                <p className="text-muted-foreground font-medium leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FLOW / TIMELINE SECTION */}
      <section id="flow" className="py-24 px-6 border-b border-border relative overflow-hidden bg-muted/5">
        <div className="max-w-4xl mx-auto" ref={timelineRef}>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mb-20 text-center"
          >
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-background border border-border mb-6 font-mono text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
              Operational Sequence
            </div>
            <h2 className="text-5xl md:text-6xl font-bold italic uppercase tracking-tighter">Execution Flow</h2>
          </motion.div>

          <div className="relative border-l-2 border-border pl-8 md:pl-16 ml-4 md:ml-8 py-8">
            <motion.div 
              className="absolute top-0 left-[-2px] w-[2px] bg-primary origin-top"
              style={{ scaleY: timelineProgress, height: '100%' }} 
            />

            {[
              { step: "01", action: "DEF", title: "Target Definition", desc: "Select protocol. Input URI. Set parameters." },
              { step: "02", action: "CFG", title: "Payload Construction", desc: "Inject headers, attach auth, format body data." },
              { step: "03", action: "EXE", title: "Transmission", desc: "Execute request via local proxy or direct browser fetch." },
              { step: "04", action: "RCV", title: "Telemetry Review", desc: "Analyze response payload, headers, and execution latency." },
            ].map((item, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-20%" }}
                transition={{ duration: 0.5 }}
                className="relative mb-20 last:mb-0"
              >
                <div className="absolute -left-[41px] md:-left-[73px] top-1 w-4 h-4 bg-background border-2 border-primary" />
                
                <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-start md:items-baseline">
                  <div className="text-border font-bold text-6xl italic tracking-tighter shrink-0 w-24 opacity-50 group-hover:opacity-100 group-hover:text-primary transition-colors">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold uppercase tracking-tight mb-2 flex items-center gap-3">
                      <span className="font-mono text-sm tracking-widest text-primary bg-primary/10 px-2 py-1 rounded-md">{item.action}</span>
                      <span className="text-foreground">{item.title}</span>
                    </h3>
                    <p className="text-muted-foreground font-medium text-lg">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-32 px-6 bg-background relative overflow-hidden flex flex-col items-center text-center">
        
        <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
             style={{ backgroundImage: 'radial-gradient(hsl(var(--foreground)) 2px, transparent 2px)', backgroundSize: '30px 30px' }} />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-3xl"
        >
          <div className="w-16 h-16 mx-auto bg-primary/10 border border-primary/30 flex items-center justify-center rounded-full mb-8">
            <Terminal className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-5xl sm:text-7xl font-bold italic uppercase tracking-tighter mb-8 leading-[0.9]">
            Initialize Workspace
          </h2>
          <p className="text-muted-foreground text-lg md:text-xl font-medium mb-10 max-w-xl mx-auto">
            Ready to interact with your endpoints? No installation required. Runs entirely in your browser.
          </p>
          <Link href="/workspace" className="inline-flex items-center gap-4 h-16 px-10 bg-primary text-black font-semibold text-xl uppercase tracking-wider hover:bg-white transition-all rounded-md shadow-[0_0_20px_hsl(var(--primary)/0.3)] hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)] group">
            Connect Now <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 px-6 bg-black/40 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono font-semibold tracking-widest text-muted-foreground uppercase">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-primary" />
          <span className="text-foreground">API Tester // Terminal</span>
        </div>
        <div className="flex items-center gap-6">
          <span>Status: Active</span>
          <span className="hidden md:inline">Protocol: HTTP/WS</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
