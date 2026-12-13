import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

interface MemeItem {
  tag: string;
  topText: string;
  bottomText: string;
  emoji: string;
  caption: string;
}

const LEGAL_MEMES: MemeItem[] = [
  {
    tag: 'NDA Reality Check',
    topText: 'Me: "Just a quick 2-page NDA."',
    bottomText: 'Page 38, Section 19.4(c): Unlimited liability & perpetual exclusivity.',
    emoji: '🧐📄',
    caption: 'Scanning every clause so nothing sneaks past page 38...',
  },
  {
    tag: 'Auto-Renewal Trap',
    topText: 'Vendor: "Cancel anytime!"',
    bottomText: 'Contract: "Written notice via carrier pigeon 90 days before a full moon."',
    emoji: '🕵️‍♂️🔍',
    caption: 'Checking renewal windows and termination traps...',
  },
  {
    tag: 'Fine Print Energy',
    topText: 'Legal: "Did you read the indemnification clause?"',
    bottomText: 'Me: "I scrolled really fast, does that count?"',
    emoji: '😅⚖️',
    caption: 'Cross-checking liability caps and indemnity obligations...',
  },
  {
    tag: 'Payment Terms',
    topText: 'Invoice due: Net 15.',
    bottomText: 'Late fee: 4% per day + Vendor owns your office coffee machine.',
    emoji: '☕💸',
    caption: 'Inspecting payment terms and hidden penalty clauses...',
  },
  {
    tag: 'Almost Done',
    topText: 'Reading 10,000 words of legalese...',
    bottomText: 'Turning "hereinafter forthwith" into plain English.',
    emoji: '⚡🤖',
    caption: 'Grounding every risk finding to exact page & section references...',
  },
];

interface Props {
  isAnalyzing: boolean;
  filename?: string;
}

export const AnalyzingMemeLoader: React.FC<Props> = ({ isAnalyzing, filename }) => {
  const [showMeme, setShowMeme] = useState(false);
  const [memeIndex, setMemeIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setShowMeme(false);
      setMemeIndex(0);
      setElapsedSec(0);
      return;
    }

    const delayTimer = window.setTimeout(() => {
      setShowMeme(true);
    }, 3500);

    const secTimer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    const rotateTimer = window.setInterval(() => {
      setMemeIndex((idx) => (idx + 1) % LEGAL_MEMES.length);
    }, 4500);

    return () => {
      window.clearTimeout(delayTimer);
      window.clearInterval(secTimer);
      window.clearInterval(rotateTimer);
    };
  }, [isAnalyzing]);

  if (!isAnalyzing || !showMeme) return null;

  const meme = LEGAL_MEMES[memeIndex];

  return (
    <div className="mt-4 rounded-xl bg-slate-900 text-white border border-slate-700 p-5 shadow-md transition-all">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
          <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
          <span>
            Analysing {filename ? `"${filename}"` : 'contract'} • {elapsedSec}s elapsed
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-violet-600/30 border border-violet-400/30 text-[11px] font-semibold text-violet-200">
          {meme.tag}
        </span>
      </div>

      <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-4 flex flex-col sm:flex-row items-center gap-4">
        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 border border-slate-700 flex items-center justify-center text-3xl shrink-0">
          {meme.emoji}
        </div>
        <div className="flex-1 text-center sm:text-left space-y-1.5">
          <p className="text-xs font-semibold text-slate-300">{meme.topText}</p>
          <p className="text-sm font-bold text-amber-300">{meme.bottomText}</p>
          <p className="text-[11px] text-slate-400 flex items-center justify-center sm:justify-start gap-1 pt-0.5">
            <Sparkles className="w-3 h-3 text-blue-400" />
            {meme.caption}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span>Contract IQ Legal Humor Break while AI verifies clauses</span>
        <button
          type="button"
          onClick={() => setMemeIndex((idx) => (idx + 1) % LEGAL_MEMES.length)}
          className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
        >
          Next meme →
        </button>
      </div>
    </div>
  );
};
