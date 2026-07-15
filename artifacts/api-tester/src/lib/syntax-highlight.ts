// Wraps keys/strings/numbers/booleans/null in colored <span> tags for the
// response viewer. Regex-based rather than a full JSON parser/AST — good
// enough for display-only syntax highlighting, not meant to validate JSON.
export function highlightJSON(jsonStr: string) {
  if (typeof jsonStr !== 'string') {
    try {
      jsonStr = JSON.stringify(jsonStr, null, 2);
    } catch {
      return '';
    }
  }
  
  // Escape HTML special characters first so response bodies containing
  // "<" or "&" can't inject markup into the page.
  const escaped = jsonStr
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
    
  // Single regex pass matches strings (keys and values), booleans, null,
  // and numbers, then color-codes each match based on what it looks like.
  return escaped.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
    let cls = 'text-blue-500 dark:text-blue-400'; // number
    if (/^"/.test(match)) {
      if (/:$/.test(match)) {
        cls = 'text-blue-600 dark:text-blue-400 font-medium'; // key
      } else {
        cls = 'text-green-600 dark:text-green-400'; // string
      }
    } else if (/true|false/.test(match)) {
      cls = 'text-amber-500 dark:text-amber-400'; // boolean
    } else if (/null/.test(match)) {
      cls = 'text-muted-foreground'; // null
    }
    return `<span class="${cls}">${match}</span>`;
  });
}
