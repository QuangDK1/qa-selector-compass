import React, { useState } from 'react';
import { Clipboard, Check } from 'lucide-react';

interface SelectorCardProps {
  label: string;
  value: string | null;
  description?: string;
}

export const SelectorCard: React.FC<SelectorCardProps> = ({ label, value, description }) => {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-800 rounded-md border border-slate-700 mb-3 overflow-hidden shadow-sm hover:border-slate-600 transition-colors">
      <div className="flex justify-between items-center px-3 py-2 bg-slate-900/50 border-b border-slate-700">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">{label}</span>
          {description && <span className="text-[10px] text-slate-400">{description}</span>}
        </div>
        <button
          onClick={handleCopy}
          className="text-slate-400 hover:text-white transition-colors focus:outline-none"
          title="Copy to clipboard"
        >
          {copied ? <Check size={14} className="text-green-400" /> : <Clipboard size={14} />}
        </button>
      </div>
      <div className="p-3 font-mono text-xs text-slate-200 break-all leading-relaxed select-all">
        {value}
      </div>
    </div>
  );
};