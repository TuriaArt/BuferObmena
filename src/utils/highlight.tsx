import React from 'react';

const KEYWORDS: Record<string, Set<string>> = {
  ts: new Set([
    'import', 'from', 'export', 'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
    'type', 'interface', 'async', 'await', 'new', 'class', 'extends', 'default', 'as', 'of', 'in', 'true', 'false', 'null', 'undefined',
  ]),
  css: new Set(['blur', 'saturate', 'linear-gradient', 'rgba', 'important', 'var', 'url', 'calc']),
  sql: new Set(['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER', 'BY', 'DESC', 'ASC', 'LIMIT', 'JOIN', 'ON', 'GROUP', 'INSERT', 'INTO', 'VALUES', 'COUNT', 'AS', 'DISTINCT']),
  ps: new Set(['Set-Clipboard', 'Get-ChildItem', 'Write-Host', 'param', 'function', 'return', 'if', 'foreach', 'Copy-Item']),
};

export function renderCodeLine(line: string, lang = 'ts', lineIdx: number): React.ReactNode {
  const langKey = lang.toLowerCase().includes('sql')
    ? 'sql'
    : lang.toLowerCase().includes('css')
      ? 'css'
      : lang.toLowerCase().includes('powershell') || lang.toLowerCase() === 'ps1' || lang.toLowerCase() === 'bash'
        ? 'ps'
        : 'ts';

  // Trim leading spaces and render indentation explicitly
  const indentMatch = line.match(/^\s*/);
  const indent = indentMatch ? indentMatch[0] : '';
  const rest = line.slice(indent.length);

  if (rest.startsWith('//') || rest.startsWith('--') || (langKey === 'ps' && rest.startsWith('#'))) {
    return (
      <span key={lineIdx}>
        {indent}
        <span className="text-emerald-400/70 italic">{rest}</span>
      </span>
    );
  }

  const tokens = rest.split(/(\/\/.*$|'[^']*'|"[^"]*"|`[^`]*`|\b\d+(?:\.\d+)?\b|[A-Za-z_А-Яа-яЁё-][\wА-Яа-яЁё-]*)/g);

  return (
    <span key={lineIdx}>
      {indent}
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok.startsWith('//')) {
          return (
            <span key={i} className="text-emerald-400/70 italic">
              {tok}
            </span>
          );
        }
        if (/^['"`]/.test(tok)) {
          return (
            <span key={i} className="text-amber-300/95">
              {tok}
            </span>
          );
        }
        if (/^\d/.test(tok)) {
          return (
            <span key={i} className="text-lime-300">
              {tok}
            </span>
          );
        }
        const isKw =
          (langKey === 'sql' && KEYWORDS.sql.has(tok.toUpperCase())) ||
          (langKey !== 'sql' && KEYWORDS[langKey].has(tok));
        if (isKw) {
          return (
            <span key={i} className={langKey === 'css' ? 'text-sky-300' : 'text-violet-300 font-medium'}>
              {tok}
            </span>
          );
        }
        if (langKey === 'css' && /^[a-z-]+$/.test(tok) && tokens[i + 1] === ':') {
          return (
            <span key={i} className="text-sky-300">
              {tok}
            </span>
          );
        }
        if (langKey !== 'css' && tokens[i + 1] === '(') {
          return (
            <span key={i} className="text-sky-200">
              {tok}
            </span>
          );
        }
        if (langKey === 'ps' && tok.startsWith('$')) {
          return (
            <span key={i} className="text-rose-300">
              {tok}
            </span>
          );
        }
        return <span key={i}>{tok}</span>;
      })}
    </span>
  );
}
