'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface VoiceSearchButtonProps {
  onResult: (transcript: string) => void;
  className?: string;
}

export function VoiceSearchButton({ onResult, className }: VoiceSearchButtonProps) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as any;
    if (w.SpeechRecognition || w.webkitSpeechRecognition) {
      setSupported(true);
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
    };
  }, []);

  if (!supported) return null;

  const toggleListen = () => {
    const w = window as any;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;

      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.onresult = (event: any) => {
        const text = event?.results?.[0]?.[0]?.transcript?.trim();
        if (text) {
          onResult(text);
        }
      };
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListen}
      title={listening ? 'Stop voice search' : 'Voice search'}
      aria-label={listening ? 'Stop voice search' : 'Voice search'}
      className={
        className ||
        `p-1.5 rounded-full transition cursor-pointer ${
          listening
            ? 'bg-brand-red text-white animate-pulse'
            : 'text-zinc-400 hover:text-white hover:bg-white/10'
        }`
      }
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
}
