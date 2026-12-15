'use client';

import { CITY_CHAPTERS, type CityState } from '@/domain/cityAdventure';

const colors = ['#dc6554', '#528dc7', '#edbf55', '#77a876'];

function Prop({ kind, color = '#528dc7' }: { kind: string; color?: string }) {
  const outline = { stroke: '#493b38', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  switch (kind) {
    case 'box': return <g {...outline}><path d="M-54 -20 L0 -45 55 -20 0 5Z" fill="#f5cf96"/><path d="M-54 -20 V34 L0 58 V5Z" fill={color}/><path d="M0 5 L55 -20 V33 L0 58Z" fill={color}/><path d="M-54 -20 L0 5 55 -20 M0 5 V58" fill="none"/><path d="M-30 -31 L26 -7" stroke="#fff5d9" strokeWidth="10"/><path d="M-28 11 l12 5" stroke="#fff5d9" strokeWidth="5"/></g>;
    case 'cup': return <g {...outline}><path d="M30 -22 C78 -35 78 24 33 25" fill="none" stroke={color} strokeWidth="12"/><path d="M-43 -28 L-36 28 Q0 55 36 28 L43 -28Z" fill={color}/><ellipse cy="-28" rx="43" ry="14" fill="#f5e9ca"/><path d="M-30 1 Q0 20 30 1" fill="none" stroke="#fff5d9" strokeWidth="5"/></g>;
    case 'bowl': return <g {...outline}><path d="M-53 -10 Q-42 44 0 44 Q42 44 53 -10Z" fill={color}/><ellipse cy="-10" rx="53" ry="19" fill="#f5e9ca"/></g>;
    case 'bird': return <g {...outline}><path d="M-49 5 L-69 -24 -34 -12 Q-24 -47 8 -38 Q35 -39 38 -10 L56 0 35 9 Q21 43 -16 34 Q-43 31 -49 5Z" fill={color}/><path d="M-28 -2 Q4 -18 13 9 Q-7 29 -28 -2Z" fill="#f4d69b"/><circle cx="23" cy="-20" r="4" fill="#493b38"/></g>;
    case 'flower': return <g {...outline}><path d="M0 5 V52 M0 36 Q-36 10 -36 31 Q-30 46 0 42" fill="#76a76c"/>{Array.from({length: 6}, (_, i) => <ellipse key={i} cx="0" cy="-30" rx="15" ry="22" fill={color} transform={`rotate(${i*60} 0 -12)`}/>)}<circle cy="-12" r="15" fill="#f2c45d"/></g>;
    case 'lamp': return <g {...outline}><path d="M0 -1 V43 M-30 47 Q0 32 30 47Z" fill="#b87953" strokeWidth="7"/><path d="M-28 -46 H28 L49 1 Q0 19 -49 1Z" fill="#f5c76e"/><path d="M-18 -38 L-29 2 M18 -38 L29 2" fill="none" stroke="#df9c55"/></g>;
    case 'book': return <g {...outline}><path d="M0 -20 Q-20 -43 -55 -27 V30 Q-19 19 0 42 Q24 18 55 30 V-27 Q20 -43 0 -20Z" fill={color}/><path d="M0 -20 V42 M-45 -12 Q-22 -21 -9 -8 M10 -8 Q28 -22 45 -12" fill="none"/></g>;
    case 'tree': return <g {...outline}><path d="M-11 7 L-16 53 H17 L10 7" fill="#aa7550"/><path d="M-44 8 Q-66 -17 -38 -32 Q-34 -60 -6 -47 Q18 -65 35 -37 Q65 -25 46 5 Q26 25 4 14 Q-22 28 -44 8Z" fill="#80a86a"/></g>;
    case 'sun': return <g {...outline}><g stroke="#e7aa40" strokeWidth="6">{Array.from({length: 8}, (_,i)=><path key={i} d="M0 -38 V-53" transform={`rotate(${i*45})`}/>)}</g><circle r="31" fill="#f5c75b"/><path d="M-11 3 Q0 15 11 3" fill="none"/><circle cx="-12" cy="-7" r="3" fill="#493b38"/><circle cx="12" cy="-7" r="3" fill="#493b38"/></g>;
    case 'can': return <g {...outline}><path d="M-31 -32 H31 V34 Q0 48 -31 34Z" fill={color}/><ellipse cy="-32" rx="31" ry="11" fill="#d5d5c7"/><path d="M-25 -9 H25 M-25 20 H25" fill="none" stroke="#fff0c8" strokeWidth="5"/></g>;
    case 'drum': return <g {...outline}><path d="M-43 -15 V27 Q0 48 43 27 V-15Z" fill={color}/><ellipse cy="-15" rx="43" ry="17" fill="#f7e4b2"/><path d="M-33 0 L-15 30 4 5 22 31 37 0" fill="none" stroke="#f7e4b2"/></g>;
    case 'leaf': return <g {...outline}><path d="M-40 42 Q-61 -31 42 -46 Q52 34 -40 42Z" fill="#8aab73"/><path d="M-40 42 L28 -29 M-18 19 L-28 -4 M0 1 L22 0" fill="none"/></g>;
    case 'star': return <path {...outline} d="M0 -54 L15 -17 54 -14 24 11 34 48 0 27 -34 48 -24 11 -54 -14 -15 -17Z" fill="#edbf55"/>;
    case 'paddle': return <g {...outline}><path d="M-7 51 L4 -18 13 -16 3 51Z" fill="#b77d55"/><path d="M2 -17 Q-16 -32 7 -54 Q32 -40 14 -15Z" fill="#dca478"/></g>;
    case 'water': return <path {...outline} d="M0 -55 Q-55 10 -39 34 Q0 69 39 34 Q55 10 0 -55Z" fill="#70b7d1"/>;
    default: return <circle r="35" fill={color}/>;
  }
}

function Train({ x, y, route, sound }: {x: number; y: number; route: number; sound: number}) {
  return <g transform={`translate(${x} ${y})`} className="city-train" stroke="#493b38" strokeWidth="3" strokeLinejoin="round">
    <path d="M-70 10 H70 V37 H-70Z" fill={route ? '#79a978' : '#dc6554'}/>
    <path d="M-54 10 V-40 H-8 V10 M-61 -40 H0 L-5 -49 H-56Z" fill="#e9b75c"/>
    <path d="M-45 -30 H-17 V-6 H-45Z" fill="#d8edf0"/>
    <path d="M8 10 V-14 H52 V10 M38 -14 V-32 H52 V-14" fill="#6f99ba"/>
    <circle cx="-43" cy="39" r="12" fill="#65504b"/><circle cx="43" cy="39" r="12" fill="#65504b"/>
    <path d="M-70 25 H-88 M70 25 H88" fill="none"/>
    <g transform="translate(0 -64)" stroke="#9c6a43" fill="#f5cd73"><path d="M-10 7 Q-9 -9 0 -13 Q9 -9 10 7Z"/><circle cy="10" r="4"/></g>
    <text x="80" y="-27" stroke="none" fill="#654d45" fontSize="22">{sound ? '♫' : '♪'}</text>
  </g>;
}

export function CityScene({ state, onPick, custom = false, customTarget = 1 }: {
  state: CityState; onPick: (n: number) => void; custom?: boolean; customTarget?: number;
}) {
  const chapter = CITY_CHAPTERS[custom ? 0 : state.chapter];
  const step = custom ? 'find' : state.step;
  const palette = chapter.scene === 'port' ? ['#d8edf1','#8ebfca'] :
    chapter.scene === 'forest' ? ['#e4edd0','#9fbc83'] :
    chapter.scene === 'cinema' ? ['#e3d9ee','#a596c3'] : ['#f7e5ca','#d7b68d'];
  const items = step === 'find' ? (chapter.noun ? ['box','box'] : chapter.labels) :
    step === 'route' ? (chapter.scene === 'station' ? ['book','box'] :
      chapter.scene === 'port' ? ['cup','bowl'] : chapter.scene === 'forest' ? ['tree','flower'] :
      chapter.scene === 'cinema' ? ['lamp','book'] : ['bird','sun']) :
    chapter.scene === 'port' ? ['water','paddle'] : chapter.scene === 'forest' ? ['bird','leaf'] :
      chapter.scene === 'cinema' ? ['book','star'] : chapter.scene === 'show' ? ['drum','bird'] : ['cup','can'];
  const resolved = custom ? false : step === 'finish' || step === 'sound';
  return <div className="city-scene">
    <svg viewBox="0 0 960 460" role="group" aria-label={`Cena ilustrada de ${chapter.title}`}>
      <defs>
        <linearGradient id="citySky" x2="0" y2="1"><stop stopColor={palette[0]}/><stop offset="1" stopColor="#fff1d8"/></linearGradient>
        <linearGradient id="cityFloor" x2="0" y2="1"><stop stopColor={palette[1]}/><stop offset="1" stopColor="#b38d74"/></linearGradient>
        <pattern id="cityGrain" width="24" height="21" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1" fill="#684834" opacity=".15"/><path d="M14 14 l5 -1" stroke="#684834" opacity=".14"/></pattern>
      </defs>
      <rect width="960" height="460" fill="url(#citySky)"/>
      <path d="M0 280 Q180 240 330 278 T650 264 T960 260 V460 H0Z" fill="url(#cityFloor)"/>
      <rect width="960" height="460" fill="url(#cityGrain)"/>
      {chapter.scene === 'station' && <>
        <path d="M0 0 H960 V48 Q810 32 690 51 Q510 24 365 54 Q175 30 0 58Z" fill="#b88064" stroke="#725140" strokeWidth="4"/>
        <path d="M30 16 Q120 36 200 14 M470 17 Q580 40 670 12 M745 14 Q840 38 935 15" fill="none" stroke="#80533f" strokeWidth="5"/>
        <g transform="translate(480 113)" stroke="#674a3d" strokeWidth="3">
          <path d="M-90 30 V-24 L0 -65 90 -24 V30Z" fill="#d99266"/>
          <path d="M-105 -22 L0 -78 105 -22 91 -13 0 -62 -91 -13Z" fill="#816f92"/>
          <path d="M-16 30 V-9 Q0 -31 16 -9 V30" fill="#765c52"/>
          <circle cy="-42" r="10" fill="#f7dc98"/>
          <path d="M-68 -4 H-38 V16 H-68Z M38 -4 H68 V16 H38Z" fill="#d7e9e4"/>
        </g>
        <path d="M0 395 Q250 335 480 366 T960 348" fill="none" stroke="#73594a" strokeWidth="9"/>
        <path d="M0 411 Q250 351 480 382 T960 364" fill="none" stroke="#73594a" strokeWidth="9"/>
        {Array.from({length: 20}, (_,i)=><path key={i} d={`M${i*51} ${389-24*Math.sin(i/3)} l-7 27`} stroke="#87654f" strokeWidth="5"/>)}
      </>}
      {chapter.scene === 'port' && <g fill="none" stroke="#4c9bad" strokeWidth="4">{Array.from({length: 5},(_,i)=><path key={i} d={`M0 ${300+i*32} q30 -13 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0`}/>)}</g>}
      {chapter.scene === 'forest' && [70,170,790,900].map((x,i)=><g key={x} transform={`translate(${x} ${165+i%2*25}) scale(1.3)`}><Prop kind="tree"/></g>)}
      {chapter.scene === 'cinema' && <g><path d="M220 40 H740 V265 H220Z" fill="#fff1cc" stroke="#795b66" strokeWidth="6"/><path d="M220 40 Q270 115 233 244 L195 255 V40Z M740 40 Q690 115 727 244 L765 255 V40Z" fill="#976c94"/></g>}
      {chapter.scene === 'show' && <g>{Array.from({length: 9},(_,i)=><path key={i} d={`M${i*120} 35 l45 0 -22 34Z`} fill={colors[i%4]}/>)}</g>}
      {step !== 'finish' && <g>
        {[0,1].map((i)=><g key={i} transform={`translate(${i ? 690 : 270} 260)`}
          role="button" tabIndex={0} aria-label={step === 'find' ? (chapter.noun ? (i ? 'Caixa azul' : 'Caixa vermelha') : (i ? 'Objeto da direita' : 'Objeto da esquerda')) : step === 'route' ? chapter.routes[i] : chapter.sounds[i]}
          onClick={()=>onPick(i)} onKeyDown={e=>{if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); }}} className="city-object" opacity={resolved && i !== (state.choices[state.chapter]?.route ?? 0) && step === 'route' ? .85 : 1}>
          <ellipse cy="60" rx="75" ry="15" fill="#634d42" opacity=".18"/>
          <Prop kind={String(items[i])} color={colors[i]}/>
        </g>)}
      </g>}
      <image href="/art/poc-sprites/kitten-idle.png" x="395" y="220" width="150" height="135" preserveAspectRatio="xMidYMid meet" className="city-kitten"/>
      {step === 'route' && chapter.scene === 'station' && <g transform="translate(480 340)" stroke="#795d47" strokeWidth="4"><path d="M-62 14 H62 V26 H-62Z" fill="#c4976c"/><path d="M-62 14 L-38 -7 H39 L62 14Z" fill="#e0b98d"/></g>}
      {resolved && chapter.scene === 'station' && <g transform="translate(480 340)" stroke="#795d47" strokeWidth="4">
        {state.choices[state.chapter]?.route === 0 ?
          <><path d="M-70 9 L0 -15 70 9 0 24Z" fill="#cf9b66"/><path d="M0 -15 V24 M-55 9 L-8 1 M12 1 L55 9" fill="none"/></> :
          <><path d="M-45 9 H45 V25 H-45Z" fill="#b98155"/><path d="M-45 9 L-22 -12 H22 L45 9Z" fill="#e0b98d"/></>}
      </g>}
      {resolved && chapter.scene === 'port' && <g transform={`translate(480 350) scale(${state.choices[state.chapter]?.route ? 1.25 : 1})`}><Prop kind={state.choices[state.chapter]?.route ? 'bowl' : 'cup'} color="#78a9c5"/></g>}
      {resolved && chapter.scene === 'forest' && <g transform="translate(480 350)"><Prop kind={state.choices[state.chapter]?.route ? 'flower' : 'tree'} color="#e1a273"/></g>}
      {resolved && chapter.scene === 'cinema' && <g transform="translate(480 135)" opacity=".65"><Prop kind={state.choices[state.chapter]?.route ? 'star' : 'bird'} color="#806c86"/></g>}
      {resolved && chapter.scene === 'station' && <Train x={step === 'finish' ? 580 : 190} y={375} route={state.choices[state.chapter]?.route ?? 0} sound={state.choices[state.chapter]?.sound ?? 0}/>}
      {step === 'finish' && chapter.scene !== 'station' && <g transform="translate(480 365)"><Prop kind={chapter.scene === 'port' ? 'cup' : chapter.scene === 'forest' ? 'bird' : chapter.scene === 'cinema' ? 'lamp' : 'sun'} color="#edbf55"/></g>}
      {step === 'find' && state.tried && !custom && chapter.scene === 'station' &&
        <g transform={`translate(${state.target ? 270 : 690} 216) scale(.45)`} className="city-reaction"><Prop kind="bird" color="#edbf55"/></g>}
      {step === 'find' && [0,1].map(i=><g key={i} transform={`translate(${i ? 690 : 270} 340)`}><rect x="-80" y="-12" width="160" height="32" rx="16" fill="#fff8e7" stroke="#9b755e"/><text y="9" textAnchor="middle" fontSize="17" fontWeight="bold" fill="#493b38">{chapter.noun ? (i ? 'Azul' : 'Vermelha') : i ? 'Direita' : 'Esquerda'}</text></g>)}
    </svg>
    {step !== 'finish' && <div className="city-pick" aria-label="Escolha um objeto">
      {[0,1].map(i=><button key={i} type="button" onClick={()=>onPick(i)}>{step === 'find' ? (chapter.noun ? (i ? 'Caixa azul' : 'Caixa vermelha') : (i ? 'Objeto da direita' : 'Objeto da esquerda')) :
        step === 'route' ? chapter.routes[i] : chapter.sounds[i]}</button>)}
    </div>}
    {custom && <span className="sr-only">Alvo escolhido para o enigma {customTarget}</span>}
  </div>;
}
