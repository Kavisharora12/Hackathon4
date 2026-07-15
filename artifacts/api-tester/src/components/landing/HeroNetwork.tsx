import { useRef } from "react";
import { motion, useInView } from "framer-motion";

// Purely decorative data for the landing-page hero: a handful of "endpoint
// chips" that appear to orbit a central hub. No real requests are made here.
const nodes = [
  { id: 1, label: "GET /users", x: -140, y: -100, method: "GET" },
  { id: 2, label: "POST /auth", x: 140, y: -80, method: "POST" },
  { id: 3, label: "PUT /profile", x: -160, y: 80, method: "PUT" },
  { id: 4, label: "DELETE /cache", x: 120, y: 120, method: "DELETE" },
  { id: 5, label: "WS /stream", x: 0, y: -160, method: "WS" },
  { id: 6, label: "PATCH /settings", x: 0, y: 160, method: "PATCH" },
];

export function HeroNetwork() {
  const containerRef = useRef<HTMLDivElement>(null);
  // Animation only plays once the hero scrolls into view, instead of firing
  // (invisibly) as soon as the page mounts.
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

  return (
    <div ref={containerRef} className="relative w-full max-w-lg mx-auto aspect-square flex items-center justify-center">
      {/* Central Hub */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={isInView ? { scale: 1, opacity: 1 } : {}}
        transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
        className="absolute z-20 w-24 h-24 rounded-full border border-primary/50 bg-background flex items-center justify-center shadow-[0_0_30px_-5px_hsl(var(--primary))]"
      >
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center relative">
          <div className="w-8 h-8 rounded-full bg-primary animate-pulse shadow-[0_0_15px_hsl(var(--primary))]" />
        </div>
      </motion.div>

      {/* Orbiting Nodes and Lines */}
      {nodes.map((node, i) => (
        <div key={node.id} className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {/* Connection Line */}
          <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 10 }}>
            <motion.line
              x1="50%"
              y1="50%"
              x2={`calc(50% + ${node.x}px)`}
              y2={`calc(50% + ${node.y}px)`}
              stroke="hsl(var(--primary) / 0.3)"
              strokeWidth="1"
              strokeDasharray="4 4"
              initial={{ pathLength: 0 }}
              animate={isInView ? { pathLength: 1 } : {}}
              transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: "easeOut" }}
            />
          </svg>

          {/* Node Chip */}
          <motion.div
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
            animate={isInView ? { opacity: 1, x: node.x, y: node.y, scale: 1 } : {}}
            transition={{ type: "spring", bounce: 0.4, duration: 0.8, delay: 0.3 + i * 0.1 }}
            className="absolute z-30 pointer-events-auto"
          >
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 3 + i * 0.5, ease: "easeInOut", delay: i * 0.2 }}
              className="flex items-center gap-2 bg-background border border-border px-2 py-1 rounded-md shadow-lg"
            >
              <span className={`text-[10px] font-semibold font-mono tracking-wider px-1.5 py-0.5 rounded-sm bg-muted/50 text-foreground`}>
                <span className={`method-${node.method.toLowerCase()} inline-block mr-1 w-1.5 h-1.5 rounded-full`} style={{ backgroundColor: `hsl(var(--method-${node.method.toLowerCase()}, var(--primary)))` }} />
                {node.method}
              </span>
              <span className="text-xs font-mono font-semibold text-muted-foreground whitespace-nowrap">
                {node.label.split(' ')[1]}
              </span>
            </motion.div>
          </motion.div>
        </div>
      ))}
      
      {/* Background Rings */}
      <div className="absolute inset-0 flex items-center justify-center z-0">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
          className="w-[200px] h-[200px] rounded-full border border-border/40 border-dashed"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 40, ease: "linear" }}
          className="absolute w-[320px] h-[320px] rounded-full border border-border/20 border-dashed"
        />
      </div>
    </div>
  );
}
