'use client';

// Full document navigation uses the precached HTML when offline.
/* eslint-disable @next/next/no-html-link-for-pages */

import { useEffect, useRef, useState } from 'react';
import { AppApplicationService } from '@/application/appService';
import { CityScene } from '@/components/CityScene';
import { WORD_BY_ID } from '@/content/mvpCatalog';
import { advanceCity, CITY_CHAPTERS, CITY_STORIES, cityInstruction, initialCity, nextCity, parseCity, type CityState } from '@/domain/cityAdventure';

let audioContext: AudioContext | null = null;
function playNote(note: number, volume: number) {
  try {
    const ctx = audioContext ??= new AudioContext();
    void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note % 2 ? 'triangle' : 'sine';
    osc.frequency.value = [261.63, 329.63, 392, 440, 523.25][note % 5];
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.13), t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.44);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  } catch { /* Sound is optional. */ }
}

// Short, locally synthesized instruments. Each pair belongs to one chapter.
function playInstrument(chapter: number, choice: number, volume: number) {
  if (!volume) return;
  try {
    const ctx = audioContext ??= new AudioContext();
    void ctx.resume();
    const tones = [
      [[1120, 0.32], [220, 0.23]], [[660, 0.22], [440, 0.30]],
      [[880, 0.28], [330, 0.16]], [[784, 0.22], [523, 0.32]],
      [[392, 0.25], [659, 0.35]],
    ];
    const pair = tones[chapter % tones.length][choice % 2];
    const start = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = start + i * 0.075;
      oscillator.type = choice ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(pair[0] * (i ? 1.5 : 1), t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.09), t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + pair[1]);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(t); oscillator.stop(t + pair[1] + 0.02);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    }
  } catch { /* Sound is optional. */ }
}

export default function AdventurePage() {
  const [service] = useState(() => new AppApplicationService());
  const [state, setState] = useState<CityState | null>(null);
  const [profile, setProfile] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [message, setMessage] = useState('');
  const [textHint, setTextHint] = useState(false);
  const [heard, setHeard] = useState(false);
  const [mode, setMode] = useState<'story' | 'studio' | 'custom' | 'music'>('story');
  const [customTarget, setCustomTarget] = useState(1);
  const [customSolved, setCustomSolved] = useState(false);
  const [customHint, setCustomHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stopPlayback = () => { timers.current.forEach(clearTimeout); timers.current = []; };


  useEffect(() => {
    let live = true;
    Promise.all([service.bootstrap(), service.getCityAdventure()]).then(([boot, raw]) => {
      if (!live) return;
      setProfile(Boolean(boot.profile));
      setReduced(Boolean(boot.settings?.reducedMotion));
      setVolume(boot.settings?.sfxVolume ?? 0.8);
      setState(parseCity(raw));
    }).catch(() => { if (live) setMessage('Não foi possível abrir o progresso. Recarregue a página.'); });
    return () => { live = false; timers.current.forEach(clearTimeout); service.audio.stopAll(); };
  }, [service]);

  const speak = async (phrase: string) => {
    await service.audio.unlockByGesture();
    if (!service.audio.speakEnglish(phrase)) {
      if (mode === 'custom') setCustomHint(true);
      else {
        setTextHint(true);
        if (state) void save({...state, helped: true});
      }
      setMessage('O áudio está indisponível. A pista escrita está aberta.');
    } else setHeard(true);
  };
  const save = async (next: CityState, practice?: { wordId: string; selected: string; correct: boolean; first: boolean; helped: boolean; context: string }) => {
    if (busyRef.current) return false;
    busyRef.current = true; setBusy(true);
    try {
      if (practice) {
        await service.recordPractice({ itemId: 'city-find', wordId: practice.wordId,
          contextId: practice.context, selectedOptionId: practice.selected, correct: practice.correct,
          firstAttempt: practice.first, assistance: practice.helped ? 'hint' : 'none', checkpoint: JSON.stringify(next) });
      } else await service.saveCityAdventure(JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      setMessage('Não foi possível salvar. Tente novamente.');
      return false;
    } finally { busyRef.current = false; setBusy(false); }
  };
  if (!state) return <main className="city-wrap"><p role="status">{message || 'Abrindo a cidade…'}</p><a href="/">Início</a></main>;
  if (!profile) return <main className="city-wrap"><p>Configure seu perfil na tela inicial para guardar a aventura.</p><a href="/">Voltar ao início</a></main>;
  const chapter = CITY_CHAPTERS[state.chapter];
  const instruction = cityInstruction(state);
  const choose = async (n: number) => {
    if (busyRef.current) return;
    if (mode === 'custom') {
      if (customSolved) return;
      if (n === customTarget) { setCustomSolved(true); setMessage('Você encontrou a caixa!'); if (volume) playNote(2, volume); }
      else { setCustomHint(true); setMessage('O passarinho de papel estava nessa caixa. Tente a outra!'); }
      return;
    }
    if (mode !== 'story' || state.step === 'finish') return;
    if (state.step === 'find' && !heard && !textHint) {
      setMessage('Ouça a pista ou abra a ajuda para descobrir onde procurar.');
      return;
    }
    const next = advanceCity(state, n);
    const correct = n === state.target;
    const practice = state.step === 'find' ? {
      wordId: chapter.words[state.target], selected: chapter.labels[n], correct,
      first: !state.tried && !state.helped && !textHint, helped: state.helped || textHint,
      context: `city-${chapter.id}-find`,
    } : undefined;
    if (!await save(next, practice)) return;
    if (volume) {
      if (state.step === 'sound') playInstrument(state.chapter, n, volume);
      else playNote(correct || !practice ? n + state.chapter : 0, volume);
    }
    if (!practice || correct) setTextHint(false);
    setMessage(practice ? (correct ? 'A gatinha encontrou! Escolha como continuar.' : 'A caixa abriu com um som engraçado. Ouça a pista e tente a outra.') :
      state.step === 'route' ? 'Caminho aberto! Escolha o som.' : 'A cena está pronta!');
  };
  const startMode = (next: typeof mode) => { stopPlayback(); setMode(next); setMessage(''); setTextHint(false); setHeard(false); setCustomSolved(false); setCustomHint(false); service.audio.stopAll(); };
  const playShow = () => {
    stopPlayback();
    if (!volume) return;
    state.choices.forEach((c,i) => timers.current.push(setTimeout(()=>playInstrument(i,c.sound,volume), i * 650)));
    state.score.forEach((n,i) => timers.current.push(setTimeout(()=>playNote(n,volume), (state.choices.length + i) * 650)));
  };
  return <main className={`city-wrap ${reduced ? 'city-reduced' : ''}`}>
    <header className="city-header">
      <a href="/">← Início</a>
      <div><p className="city-eyebrow">ChiCat · Aventura</p><h1>A cidade debaixo do sofá</h1></div>
      <button type="button" onClick={()=>{stopPlayback(); setVolume(v=>v ? 0 : 0.8); service.audio.stopAll();}} aria-pressed={volume > 0}>{volume ? '♪ Som ligado' : 'Som desligado'}</button>
    </header>
    <nav className="city-tabs" aria-label="Modos da cidade">
      {([['story','Aventura'],['studio','Criar enigma'],['custom','Resolver enigma'],['music','Palco musical']] as const).map(([key,label]) =>
        <button key={key} type="button" aria-pressed={mode === key} onClick={()=>startMode(key)}>{label}</button>)}
    </nav>
    {mode === 'story' && <>
      <section className="city-story-heading">
        <span className="city-eyebrow">Capítulo {state.chapter + 1} de {CITY_CHAPTERS.length}</span>
        <h2>{chapter.title}</h2>
        <p className="city-story-text">{CITY_STORIES[state.chapter]}</p>
        <p>{state.step === 'find' ? chapter.goal + '. Abra o lugar da pista.' : state.step === 'route' ?
          'Como a gatinha pode continuar? Os dois caminhos funcionam.' : state.step === 'sound' ?
          'Escolha o som que vai acompanhar a cena.' : 'Sua escolha ficou guardada na cidade!'}</p>
      </section>
      <CityScene state={state} onPick={n=>void choose(n)}/>
      {state.step === 'find' && <div className="city-actions">
        <button type="button" onClick={()=>{if(volume) void speak(instruction); else { setTextHint(true); void save({...state, helped:true}); }}}>🔊 Ouvir pista em inglês</button>
        <button type="button" onClick={async()=>{if (await save({...state, helped:true})) setTextHint(true);}}>Ver pista e ajuda</button>
        {textHint && <p>{instruction} · {chapter.noun ? `Está na caixa ${state.target ? 'azul' : 'vermelha'}.` : `Procure “${WORD_BY_ID.get(chapter.words[state.target])?.glossPt ?? chapter.objectPt}”.`}</p>}
      </div>}
      {state.step === 'finish' && <div className="city-actions">
        {state.chapter < CITY_CHAPTERS.length - 1 ?
          <button type="button" disabled={busy} onClick={async()=>{if(await save(nextCity(state))) {setMessage(''); setTextHint(false); setHeard(false);}}}>Próximo capítulo →</button> :
          <button type="button" onClick={()=>startMode('music')}>Abrir o palco musical ♪</button>}
      </div>}
    </>}
    {mode === 'studio' && <section className="city-panel">
      <h2>Crie uma pista para alguém</h2>
      <p>Escolha onde esconder a colher. Entregue o iPad para outra pessoa e abra “Resolver enigma”.</p>
      <div className="city-actions">{['Caixa vermelha','Caixa azul'].map((label,i)=>
        <button key={label} aria-pressed={customTarget === i} onClick={()=>setCustomTarget(i)}>{label}</button>)}</div>
      <div className="city-actions"><button onClick={()=>speak(`It is in the ${customTarget ? 'blue' : 'red'} box.`)}>Ouvir minha pista</button>
        <button disabled={busy} onClick={async()=>{if(await save({...state, custom:{chapter:0,target:customTarget,side:customTarget}})) {startMode('custom'); setMessage('Enigma salvo. Passe o iPad para quem vai resolver.');}}}>Guardar e passar o iPad</button></div>
    </section>}
    {mode === 'custom' && <section className="city-panel">
      <h2>Onde está a colher?</h2>
      {state.custom ? <>
        <CityScene state={initialCity()} custom customTarget={state.custom.target} onPick={n=>void choose(n)}/>
        <div className="city-actions"><button onClick={()=>speak(`It is in the ${state.custom?.target ? 'blue' : 'red'} box.`)}>🔊 Ouvir pista</button>
        <button onClick={()=>setCustomHint(true)}>Ver pista</button>
        {customHint && <p>It is in the {state.custom.target ? 'blue' : 'red'} box.</p>}
        {customSolved && <button onClick={()=>startMode('studio')}>Criar outro enigma</button>}</div>
      </> : <button onClick={()=>startMode('studio')}>Criar primeiro enigma</button>}
    </section>}
    {mode === 'music' && <section className="city-panel">
      <h2>Palco musical</h2>
      <div className="city-music-stage" aria-label="Palco com os sons da cidade">
        {state.choices.map((c,i)=><button key={i} onClick={()=>playInstrument(i,c.sound,volume)}>
          <span aria-hidden="true">{['🚂','⛵','🌿','🎭','☀️'][i]}</span> {CITY_CHAPTERS[i].sounds[c.sound]}
        </button>)}
      </div>
      <p>Toque os sons e monte uma sequência de até oito notas.</p>
      <div className="city-actions">{[0,1,2,3,4].map((n)=><button key={n} onClick={async()=>{
        if(volume) playNote(n,volume);
        if(state.score.length < 8) await save({...state,score:[...state.score,n]});
      }}>♪ {['Dó','Mi','Sol','Lá','Dó alto'][n]}</button>)}</div>
      <p aria-label="Sequência musical">{state.score.map(n=>['Dó','Mi','Sol','Lá','Dó alto'][n]).join(' · ') || 'Nenhuma nota ainda'}</p>
      <div className="city-actions">
        <button onClick={playShow}>▶ Tocar sequência</button>
        <button onClick={()=>void save({...state,score:state.score.slice(0,-1)})}>Desfazer nota</button>
        <button onClick={()=>void save({...state,score:[...state.score].reverse()})}>Inverter ordem</button>
      </div>
      <button onClick={stopPlayback}>Parar apresentação</button>
    </section>}
    <p className="city-status" role="status" aria-live="polite">{message}</p>
    <a className="city-back" href="/play/">Explorar a casa e outras missões</a>
  </main>;
}
