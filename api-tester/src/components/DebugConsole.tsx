import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

interface LogEntry {
  id: number;
  level: 'log' | 'warn' | 'error';
  text: string;
  ts: string;
}

const PREFIXES = ['[API]', '[AUTH]', '[LOGIN]'];

function argsToText(args: unknown[]): string {
  return args
    .map((a) => (typeof a === 'object' && a !== null ? JSON.stringify(a) : String(a)))
    .join(' ');
}

let _uid = 0;

function now(): string {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

const LEVEL_COLOR: Record<LogEntry['level'], string> = {
  log: 'text-slate-200',
  warn: 'text-yellow-400',
  error: 'text-red-400',
};

export function DebugConsole() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const orig = {
      log: console.log.bind(console),
      warn: console.warn.bind(console),
      error: console.error.bind(console),
    } as const;

    function patch(level: LogEntry['level']) {
      return (...args: unknown[]) => {
        orig[level](...args);
        const text = argsToText(args);
        if (PREFIXES.some((p) => text.includes(p))) {
          setEntries((prev) => [...prev, { id: _uid++, level, text, ts: now() }]);
        }
      };
    }

    console.log = patch('log');
    console.warn = patch('warn');
    console.error = patch('error');

    return () => {
      console.log = orig.log;
      console.warn = orig.warn;
      console.error = orig.error;
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div className="mt-6 rounded-lg border border-slate-700 bg-slate-900">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700">
        <span className="text-xs font-mono text-slate-400">Console de Debug</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs text-slate-400 hover:text-slate-200"
          onClick={() => setEntries([])}
        >
          Limpar
        </Button>
      </div>

      <div ref={scrollRef} className="h-60 overflow-y-auto p-3 space-y-0.5">
        {entries.length === 0 ? (
          <p className="font-mono text-xs text-slate-500">Aguardando ações...</p>
        ) : (
          entries.map((e) => (
            <div key={e.id} className={`font-mono text-xs leading-relaxed ${LEVEL_COLOR[e.level]}`}>
              <span className="text-slate-500 mr-2 select-none">{e.ts}</span>
              {e.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
