'use client';

import { useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface RepeatWithKittyProps {
  phraseEn: string;
  onListenModel: () => void;
  onFinished: () => void;
}

/**
 * FR-016: Optional local speech practice ("Repeat with Kitty").
 * Zero audio recording stored or uploaded; always skippable without penalty.
 */
export function RepeatWithKitty({ phraseEn, onListenModel, onFinished }: RepeatWithKittyProps) {
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleStartSpeech = () => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setFeedback('Microfone automático indisponível neste navegador — fale em voz alta com a família e toque em "Já falei / Pular"!');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      setFeedback('Ouvindo... pode falar a frase em inglês!');
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        setListening(false);
        if (transcript) {
          setFeedback(`Você disse: "${transcript}". A gatinha adorou ouvir você!`);
        } else {
          setFeedback('Boa tentativa! Quer ouvir o modelo de novo ou seguir?');
        }
      };
      rec.onerror = () => {
        setListening(false);
        setFeedback('Não deu para capturar pelo microfone agora — tudo bem! Pode repetir em voz alta e seguir.');
      };
      rec.onend = () => {
        setListening(false);
      };
      rec.start();
    } catch {
      setListening(false);
      setFeedback('Microfone indisponível agora — fale em voz alta e toque em "Já falei / Pular".');
    }
  };

  return (
    <div
      data-testid="repeat-with-kitty-card"
      className="rounded-xl bg-[#D7EAF4]/55 p-4 border border-[#895447]/20 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#895447]">
            Prática Oral Opcional · Repita com a Gatinha
          </p>
          <p className="text-lg font-bold text-[#3C3433] mt-0.5">&ldquo;{phraseEn}&rdquo;</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="btn-speech-model"
          onClick={onListenModel}
          className="min-h-[44px] rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#3C3433] border border-[#895447]/25"
        >
          Ouvir modelo
        </button>
        <button
          type="button"
          data-testid="btn-speech-listen"
          disabled={listening}
          onClick={handleStartSpeech}
          className="min-h-[44px] rounded-xl bg-[#895447] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {listening ? 'Ouvindo...' : 'Falar agora (opcional)'}
        </button>
        <button
          type="button"
          data-testid="btn-speech-skip"
          onClick={onFinished}
          className="min-h-[44px] rounded-xl bg-[#D5E9D4] px-4 py-2 text-sm font-bold text-[#3C3433]"
        >
          Já falei / Pular
        </button>
      </div>

      {feedback && (
        <p data-testid="speech-feedback" className="text-sm font-medium text-[#3C3433]">
          {feedback}
        </p>
      )}
    </div>
  );
}
