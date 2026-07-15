import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Check, Code2 } from "lucide-react";
import { generateSnippet, type SnippetLang, type SnippetInput } from "@/lib/codeSnippet";

const LANGS: { value: SnippetLang; label: string }[] = [
  { value: "curl", label: "cURL" },
  { value: "fetch", label: "JS Fetch" },
  { value: "python", label: "Python" },
];

/**
 * "Copy as code" — turns the currently-built request into a runnable
 * snippet (curl / fetch / python) so a user can take what they built in
 * this tool and use it anywhere else. Generation is pure string formatting
 * in `lib/codeSnippet.ts`; this component just renders + copies it.
 */
export function CodeSnippetDialog({ request }: { request: SnippetInput }) {
  const [lang, setLang] = useState<SnippetLang>("curl");
  const [copied, setCopied] = useState(false);

  const snippet = useMemo(() => generateSnippet(lang, request), [lang, request]);

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog onOpenChange={() => setCopied(false)}>
      <DialogTrigger asChild>
        <button
          title="Copy as code"
          className="h-10 px-3 flex items-center justify-center gap-2 border border-border rounded-md bg-muted/10 text-muted-foreground hover:text-foreground hover:border-primary transition-colors text-xs font-semibold uppercase tracking-wider"
        >
          <Code2 className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl font-mono rounded-md">
        <DialogHeader>
          <DialogTitle className="uppercase tracking-widest text-sm">Copy as Code</DialogTitle>
        </DialogHeader>

        <Tabs value={lang} onValueChange={(v) => setLang(v as SnippetLang)}>
          <TabsList className="bg-muted/10 border border-border rounded-md h-9 p-0.5">
            {LANGS.map((l) => (
              <TabsTrigger
                key={l.value}
                value={l.value}
                className="text-[11px] font-semibold uppercase tracking-wider rounded-md data-[state=active]:bg-primary data-[state=active]:text-black"
              >
                {l.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative">
          <pre className="bg-muted/10 border border-border rounded-md p-4 text-xs overflow-x-auto whitespace-pre max-h-[50vh]">
            {snippet}
          </pre>
          <button
            onClick={handleCopy}
            className="absolute top-2 right-2 h-8 px-3 flex items-center gap-1.5 rounded-md border border-border bg-background hover:border-primary text-[10px] font-semibold uppercase tracking-wider transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-method-get" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
