// Generates ready-to-paste code snippets (curl / JS fetch / Python requests)
// for the currently-built request, so a user can take what they built here
// and run it outside the app. Pure string formatting — no network calls.

export type SnippetLang = "curl" | "fetch" | "python";

export interface SnippetInput {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

function shellQuote(value: string): string {
  // Single-quote the value and escape any embedded single quotes the
  // POSIX-shell way: close the quote, insert an escaped quote, reopen.
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function pyQuote(value: string): string {
  return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

export function toCurl({ method, url, headers, body }: SnippetInput): string {
  const lines = [`curl -X ${method} ${shellQuote(url)}`];
  Object.entries(headers).forEach(([key, value]) => {
    lines.push(`  -H ${shellQuote(`${key}: ${value}`)}`);
  });
  if (body) {
    lines.push(`  -d ${shellQuote(body)}`);
  }
  return lines.join(" \\\n");
}

export function toFetch({ method, url, headers, body }: SnippetInput): string {
  const opts: string[] = [`method: ${JSON.stringify(method)}`];
  if (Object.keys(headers).length > 0) {
    opts.push(`headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, "\n  ")}`);
  }
  if (body) {
    opts.push(`body: ${JSON.stringify(body)}`);
  }
  return [
    `const response = await fetch(${JSON.stringify(url)}, {`,
    `  ${opts.join(",\n  ")}`,
    `});`,
    ``,
    `const data = await response.text();`,
    `console.log(response.status, data);`,
  ].join("\n");
}

export function toPython({ method, url, headers, body }: SnippetInput): string {
  const lines = ["import requests", ""];
  lines.push(`url = ${pyQuote(url)}`);
  if (Object.keys(headers).length > 0) {
    lines.push("headers = {");
    Object.entries(headers).forEach(([key, value]) => {
      lines.push(`    ${pyQuote(key)}: ${pyQuote(value)},`);
    });
    lines.push("}");
  } else {
    lines.push("headers = {}");
  }
  if (body) {
    lines.push(`data = ${pyQuote(body)}`);
    lines.push(
      `response = requests.request(${pyQuote(method)}, url, headers=headers, data=data)`,
    );
  } else {
    lines.push(
      `response = requests.request(${pyQuote(method)}, url, headers=headers)`,
    );
  }
  lines.push("", "print(response.status_code, response.text)");
  return lines.join("\n");
}

export function generateSnippet(lang: SnippetLang, input: SnippetInput): string {
  switch (lang) {
    case "curl":
      return toCurl(input);
    case "fetch":
      return toFetch(input);
    case "python":
      return toPython(input);
  }
}
