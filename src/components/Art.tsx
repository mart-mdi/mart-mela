import type { ArtKey } from '../data/events'

/*
 * One small animated scene per event. Geometry only, drawn on a 200 x 140 stage
 * with the ground at y = 128. Motion lives in styles.css under `.art--<key>` and only
 * plays while the stall is on screen (`.is-live`).
 */

const S = { stroke: 'var(--ink)', strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

function Ground() {
  return <line x1="10" y1="128" x2="190" y2="128" stroke="var(--ground-line)" strokeWidth="3" strokeLinecap="round" />
}

const scenes = {
  fire: () => (
    <>
      <g className="a-spin" style={{ transformOrigin: '100px 58px' }}>
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a} 100 58)`}>
            <path d="M100 14 A44 44 0 0 0 64 33" fill="none" stroke="var(--marigold)" strokeWidth="7" strokeLinecap="round" opacity="0.55" />
            <path d="M100 14 A44 44 0 0 0 80 19" fill="none" stroke="var(--bulb)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="100" cy="14" r="9" fill="var(--rani)" />
            <circle cx="100" cy="14" r="4.5" fill="var(--bulb)" />
          </g>
        ))}
      </g>
      <circle cx="100" cy="88" r="9" fill="var(--chalk)" {...S} />
      <path d="M86 128 L92 100 H108 L114 128" fill="var(--rani)" {...S} />
      <path d="M92 104 L74 84 M108 104 L126 84" fill="none" {...S} stroke="var(--chalk)" />
      <Ground />
    </>
  ),

  shadow: () => (
    <>
      <path d="M8 128 L44 30 H156 L192 128 Z" fill="var(--marigold)" opacity="0.18" />
      <rect x="44" y="18" width="112" height="84" rx="4" fill="var(--bulb)" {...S} />
      <g className="a-hop">
        <ellipse className="a-ear-l" cx="90" cy="40" rx="7" ry="20" fill="var(--ink)" transform="rotate(-14 90 40)" />
        <ellipse className="a-ear-r" cx="108" cy="40" rx="7" ry="20" fill="var(--ink)" transform="rotate(14 108 40)" />
        <ellipse cx="100" cy="70" rx="22" ry="17" fill="var(--ink)" />
        <circle cx="110" cy="66" r="3" fill="var(--bulb)" />
      </g>
      <path d="M90 102 L92 128 H108 L110 102" fill="var(--night-3)" {...S} />
      <Ground />
    </>
  ),

  retro: () => (
    <>
      <rect x="30" y="26" width="140" height="88" rx="10" fill="var(--rani)" {...S} />
      <rect x="44" y="38" width="112" height="22" rx="3" fill="var(--chalk)" {...S} strokeWidth={3} />
      <rect x="62" y="68" width="76" height="30" rx="14" fill="var(--ink)" />
      {[78, 122].map((cx) => (
        <g key={cx} className="a-spin" style={{ transformOrigin: `${cx}px 83px` }}>
          <circle cx={cx} cy="83" r="11" fill="var(--chalk)" />
          {[0, 60, 120].map((a) => (
            <rect key={a} x={cx - 1.5} y="74" width="3" height="18" fill="var(--ink)" transform={`rotate(${a} ${cx} 83)`} />
          ))}
        </g>
      ))}
      <g className="a-eq">
        {[54, 64, 74, 84, 94, 104, 114, 124, 134, 144].map((x, i) => (
          <rect key={x} x={x} y="42" width="6" height="14" fill="var(--peacock)" style={{ animationDelay: `${i * -0.13}s` }} />
        ))}
      </g>
      <Ground />
    </>
  ),

  jungle: () => (
    <>
      <g className="a-squash" style={{ transformOrigin: '100px 128px' }}>
        <path d="M24 128 V70 H176 V128 Z" fill="var(--jungle)" {...S} />
        <path d="M78 128 V100 A22 22 0 0 1 122 100 V128" fill="var(--ink)" />
        {[24, 80, 136].map((x, i) => (
          <g key={x}>
            <rect x={x - 6} y="42" width="52" height="30" fill={i === 1 ? 'var(--marigold)' : 'var(--peacock)'} {...S} />
            <path d={`M${x - 6} 44 L${x + 20} 18 L${x + 46} 44 Z`} fill="var(--rani)" {...S} />
          </g>
        ))}
        <path d="M24 84 Q40 76 56 84 T88 84 T120 84 T152 84 T176 84" fill="none" stroke="var(--chalk)" strokeWidth="3" />
      </g>
      <circle className="a-jump" cx="100" cy="58" r="7" fill="var(--bulb)" {...S} strokeWidth={3} />
      <Ground />
    </>
  ),

  mouse: () => (
    <>
      <g className="a-breathe" style={{ transformOrigin: '100px 128px' }}>
        <path d="M18 128 C18 40 182 40 182 128 Z" fill="var(--rani)" {...S} />
        <path d="M46 128 C46 66 154 66 154 128" fill="none" stroke="var(--marigold)" strokeWidth="10" />
        <path d="M74 128 C74 90 126 90 126 128 Z" fill="var(--ink)" />
        <circle cx="100" cy="46" r="7" fill="var(--bulb)" />
      </g>
      {[30, 40, 160, 170].map((x) => (
        <rect key={x} x={x} y="114" width="5" height="14" rx="2" fill="var(--chalk)" />
      ))}
      <Ground />
    </>
  ),

  bull: () => (
    <>
      <ellipse cx="100" cy="126" rx="80" ry="8" fill="var(--night-3)" />
      <g className="a-buck" style={{ transformOrigin: '70px 124px' }}>
        <rect x="52" y="64" width="92" height="40" rx="18" fill="var(--marigold)" {...S} />
        <rect x="132" y="52" width="36" height="30" rx="10" fill="var(--marigold)" {...S} />
        <path d="M140 54 Q132 36 120 40 M160 54 Q168 36 180 40" fill="none" {...S} stroke="var(--chalk)" />
        <circle cx="160" cy="64" r="3" fill="var(--ink)" />
        <path d="M64 102 V124 M80 102 V124 M120 102 V124 M134 102 V124" {...S} />
        <path d="M52 74 Q36 70 34 86" fill="none" {...S} />
        <circle cx="96" cy="46" r="8" fill="var(--chalk)" {...S} />
        <path d="M96 54 V66 M96 58 L80 46" fill="none" {...S} stroke="var(--chalk)" />
      </g>
      <Ground />
    </>
  ),

  caricature: () => (
    <>
      <path d="M60 128 L82 20 M140 128 L118 20 M100 20 V128" stroke="var(--marigold)" strokeWidth="5" strokeLinecap="round" />
      <rect x="52" y="24" width="96" height="76" rx="3" fill="var(--chalk)" {...S} />
      <g className="a-draw" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round">
        <circle cx="100" cy="52" r="20" pathLength="1" />
        <path d="M92 48 h0.1 M108 48 h0.1" strokeWidth="5" pathLength="1" />
        <path d="M88 58 Q100 70 112 58" pathLength="1" />
        <path d="M100 72 V90 M90 80 H110" pathLength="1" />
      </g>
      <Ground />
    </>
  ),

  bangle: () => (
    <>
      <rect x="92" y="20" width="16" height="108" rx="6" fill="var(--night-3)" {...S} strokeWidth={3} />
      {['var(--rani)', 'var(--marigold)', 'var(--peacock)', 'var(--rani)', 'var(--bulb)'].map((c, i) => (
        <g key={i} className="a-bob" style={{ animationDelay: `${i * -0.22}s` }}>
          <ellipse cx="100" cy={44 + i * 16} rx="44" ry="11" fill="none" stroke="var(--ink)" strokeWidth="11" />
          <ellipse cx="100" cy={44 + i * 16} rx="44" ry="11" fill="none" stroke={c} strokeWidth="7" />
          <circle className="a-glint" cx={70 + i * 14} cy={36 + i * 16} r="2.5" fill="var(--chalk)" style={{ animationDelay: `${i * -0.5}s` }} />
        </g>
      ))}
      <Ground />
    </>
  ),

  hockey: () => (
    <>
      <rect x="14" y="24" width="172" height="96" rx="14" fill="var(--peacock)" {...S} />
      <path d="M100 24 V120" stroke="var(--chalk)" strokeWidth="3" opacity="0.6" />
      <circle cx="100" cy="72" r="18" fill="none" stroke="var(--chalk)" strokeWidth="3" opacity="0.6" />
      <rect x="10" y="56" width="8" height="32" rx="2" fill="var(--ink)" />
      <rect x="182" y="56" width="8" height="32" rx="2" fill="var(--ink)" />
      <g className="a-mallet-l"><circle cx="36" cy="72" r="12" fill="var(--rani)" {...S} strokeWidth={3} /></g>
      <g className="a-mallet-r"><circle cx="164" cy="72" r="12" fill="var(--marigold)" {...S} strokeWidth={3} /></g>
      <circle className="a-puck" cx="100" cy="72" r="7" fill="var(--ink)" stroke="var(--chalk)" strokeWidth="2" />
    </>
  ),

  cricket: () => (
    <>
      <rect x="14" y="70" width="46" height="40" rx="6" fill="var(--rani)" {...S} />
      <path d="M50 78 L74 72 V90 L50 96 Z" fill="var(--night-3)" {...S} strokeWidth={3} />
      {[26, 48].map((cx) => (
        <g key={cx} className="a-spin-fast" style={{ transformOrigin: `${cx}px 118px` }}>
          <circle cx={cx} cy="118" r="10" fill="var(--ink)" />
          <path d={`M${cx - 8} 118 H${cx + 8} M${cx} 110 V126`} stroke="var(--chalk)" strokeWidth="2" />
        </g>
      ))}
      <circle className="a-ball" cx="74" cy="82" r="6" fill="var(--chalk)" stroke="var(--rani)" strokeWidth="2" />
      <g className="a-stumps" style={{ transformOrigin: '166px 128px' }}>
        {[156, 166, 176].map((x) => <rect key={x} x={x - 2.5} y="72" width="5" height="56" rx="2" fill="var(--marigold)" />)}
      </g>
      <g className="a-bails">
        <rect x="154" y="66" width="12" height="4" rx="2" fill="var(--chalk)" />
        <rect x="166" y="66" width="12" height="4" rx="2" fill="var(--chalk)" />
      </g>
      <Ground />
    </>
  ),

  balloon: () => (
    <>
      <rect x="20" y="12" width="160" height="110" rx="8" fill="var(--night-3)" {...S} />
      {[
        [48, 40, 'var(--rani)'], [84, 36, 'var(--marigold)'], [120, 42, 'var(--peacock)'], [156, 36, 'var(--bulb)'],
        [64, 82, 'var(--peacock)'], [102, 84, 'var(--rani)'], [140, 80, 'var(--marigold)'],
      ].map(([x, y, c], i) => (
        <g key={i} className={i === 5 ? 'a-pop' : 'a-bob'} style={{ animationDelay: `${i * -0.3}s`, transformOrigin: `${x}px ${y}px` }}>
          <path d={`M${x} ${Number(y) + 14} q4 8 0 14`} fill="none" stroke="var(--chalk)" strokeWidth="1.5" />
          <ellipse cx={x} cy={y} rx="11" ry="14" fill={String(c)} />
          <ellipse cx={Number(x) - 4} cy={Number(y) - 5} rx="2.5" ry="4" fill="var(--chalk)" opacity="0.7" />
        </g>
      ))}
      <g className="a-aim">
        <circle cx="102" cy="84" r="16" fill="none" stroke="var(--chalk)" strokeWidth="3" />
        <path d="M102 62 V74 M102 94 V106 M80 84 H92 M112 84 H124" stroke="var(--chalk)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  ),

  sumo: () => (
    <>
      <ellipse cx="100" cy="120" rx="88" ry="12" fill="var(--marigold)" opacity="0.25" />
      <ellipse cx="100" cy="120" rx="88" ry="12" fill="none" stroke="var(--marigold)" strokeWidth="3" />
      <g className="a-shove-l">
        <circle cx="66" cy="82" r="32" fill="var(--rani)" {...S} />
        <circle cx="74" cy="42" r="11" fill="var(--chalk)" {...S} />
        <rect x="52" y="98" width="30" height="10" rx="3" fill="var(--ink)" />
      </g>
      <g className="a-shove-r">
        <circle cx="134" cy="82" r="32" fill="var(--peacock)" {...S} />
        <circle cx="126" cy="42" r="11" fill="var(--chalk)" {...S} />
        <rect x="118" y="98" width="30" height="10" rx="3" fill="var(--ink)" />
      </g>
      <g className="a-clash" stroke="var(--bulb)" strokeWidth="3" strokeLinecap="round">
        <path d="M100 30 V18 M88 34 L80 24 M112 34 L120 24" />
      </g>
    </>
  ),

  candy: () => (
    <>
      <g className="a-floss" style={{ transformOrigin: '100px 52px' }}>
        {[[100, 52, 30], [76, 58, 20], [124, 58, 20], [88, 34, 18], [114, 34, 18], [100, 72, 18]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? 'var(--floss-2)' : 'var(--floss)'} />
        ))}
        <path d="M84 44 Q100 30 116 48 Q100 66 86 52" fill="none" stroke="var(--chalk)" strokeWidth="2.5" opacity="0.7" />
      </g>
      <path d="M90 76 L100 128 L110 76 Z" fill="var(--chalk)" {...S} strokeWidth={3} />
      <path d="M93 90 L107 84 M96 104 L105 100" stroke="var(--rani)" strokeWidth="3" />
      <Ground />
    </>
  ),

  pottery: () => (
    <>
      <ellipse cx="100" cy="114" rx="70" ry="14" fill="var(--ink)" />
      <ellipse className="a-wheel" cx="100" cy="110" rx="70" ry="14" fill="none" stroke="var(--chalk)" strokeWidth="3" strokeDasharray="14 10" />
      <g className="a-rise" style={{ transformOrigin: '100px 110px' }}>
        <path d="M74 110 C66 88 82 72 86 56 C88 48 82 42 84 38 H116 C118 42 112 48 114 56 C118 72 134 88 126 110 Z" fill="var(--clay)" {...S} />
        <clipPath id="potclip"><path d="M74 110 C66 88 82 72 86 56 C88 48 82 42 84 38 H116 C118 42 112 48 114 56 C118 72 134 88 126 110 Z" /></clipPath>
        <g clipPath="url(#potclip)">
          <g className="a-throw">
            {[-40, -20, 0, 20, 40, 60].map((d) => (
              <path key={d} d={`M${80 + d} 40 Q${86 + d} 75 ${80 + d} 110`} fill="none" stroke="var(--clay-dark)" strokeWidth="3" />
            ))}
          </g>
        </g>
      </g>
    </>
  ),

  unicycle: () => (
    <>
      <g className="a-wobble" style={{ transformOrigin: '100px 128px' }}>
        <g className="a-spin-fast" style={{ transformOrigin: '100px 106px' }}>
          <circle cx="100" cy="106" r="20" fill="none" {...S} stroke="var(--chalk)" strokeWidth={5} />
          <path d="M100 86 V126 M80 106 H120 M86 92 L114 120 M114 92 L86 120" stroke="var(--chalk)" strokeWidth="2" />
        </g>
        <path d="M100 106 V70" {...S} stroke="var(--chalk)" />
        <rect x="90" y="64" width="20" height="7" rx="3" fill="var(--rani)" />
        <path d="M100 66 V34" stroke="var(--rani)" strokeWidth="14" strokeLinecap="round" />
        <circle cx="100" cy="20" r="10" fill="var(--chalk)" {...S} />
        <path d="M100 40 L70 30 M100 40 L130 30" {...S} stroke="var(--marigold)" strokeWidth={5} />
      </g>
      <Ground />
    </>
  ),

  gorilla: () => (
    <>
      <g className="a-thump-ring">
        <circle cx="100" cy="92" r="30" fill="none" stroke="var(--bulb)" strokeWidth="3" />
      </g>
      <g className="a-shake" style={{ transformOrigin: '100px 128px' }}>
        <path d="M52 128 C52 84 148 84 148 128 Z" fill="var(--fur)" {...S} />
        <ellipse cx="100" cy="98" rx="24" ry="18" fill="var(--fur-light)" />
        <circle cx="100" cy="52" r="30" fill="var(--fur)" {...S} />
        <path d="M80 62 C80 44 120 44 120 62 C120 80 80 80 80 62 Z" fill="var(--fur-light)" />
        <path d="M80 44 Q100 36 120 44" fill="none" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" />
        <circle cx="90" cy="52" r="3.5" fill="var(--ink)" />
        <circle cx="110" cy="52" r="3.5" fill="var(--ink)" />
        <path d="M94 66 h3 M103 66 h3" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        <circle className="a-fist-l" cx="84" cy="98" r="10" fill="var(--fur)" {...S} strokeWidth={3} />
        <circle className="a-fist-r" cx="116" cy="98" r="10" fill="var(--fur)" {...S} strokeWidth={3} />
      </g>
    </>
  ),

  stilt: () => (
    <>
      <g className="a-stride-body">
        <circle cx="100" cy="14" r="8" fill="var(--chalk)" {...S} strokeWidth={3} />
        <path d="M90 8 H110 L106 -2 H94 Z" fill="var(--rani)" />
        <path d="M100 22 V40" stroke="var(--marigold)" strokeWidth="12" strokeLinecap="round" />
        <path d="M100 26 L84 40 M100 26 L116 40" {...S} stroke="var(--chalk)" strokeWidth={3} />
        <g className="a-stride-l" style={{ transformOrigin: '100px 44px' }}>
          <rect x="93" y="42" width="10" height="84" rx="3" fill="var(--peacock)" />
          <path d="M93 54 h10 M93 70 h10 M93 86 h10 M93 102 h10" stroke="var(--chalk)" strokeWidth="4" />
        </g>
        <g className="a-stride-r" style={{ transformOrigin: '100px 44px' }}>
          <rect x="97" y="42" width="10" height="84" rx="3" fill="var(--rani)" />
          <path d="M97 62 h10 M97 78 h10 M97 94 h10 M97 110 h10" stroke="var(--chalk)" strokeWidth="4" />
        </g>
      </g>
      <Ground />
    </>
  ),

  panda: () => (
    <>
      <g className="a-tilt" style={{ transformOrigin: '100px 120px' }}>
        <circle cx="66" cy="34" r="14" fill="var(--ink)" stroke="var(--chalk)" strokeWidth="3" />
        <circle cx="134" cy="34" r="14" fill="var(--ink)" stroke="var(--chalk)" strokeWidth="3" />
        <ellipse cx="100" cy="72" rx="48" ry="44" fill="var(--chalk)" {...S} />
        <ellipse cx="82" cy="68" rx="11" ry="15" fill="var(--ink)" transform="rotate(30 82 68)" />
        <ellipse cx="118" cy="68" rx="11" ry="15" fill="var(--ink)" transform="rotate(-30 118 68)" />
        <g className="a-blink">
          <circle cx="84" cy="66" r="4" fill="var(--chalk)" />
          <circle cx="116" cy="66" r="4" fill="var(--chalk)" />
        </g>
        <ellipse cx="100" cy="86" rx="7" ry="5" fill="var(--ink)" />
        <path d="M92 96 Q100 102 108 96" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="74" cy="92" r="5" fill="var(--rani)" opacity="0.5" />
        <circle cx="126" cy="92" r="5" fill="var(--rani)" opacity="0.5" />
      </g>
    </>
  ),
} as Record<ArtKey, () => React.JSX.Element>

Object.assign(scenes, {
  laser: () => (
    <>
      <rect x="6" y="4" width="188" height="124" rx="6" fill="var(--ink)" />
      <rect x="40" y="70" width="34" height="58" fill="var(--night-3)" stroke="var(--peacock)" strokeWidth="2" />
      <rect x="128" y="58" width="30" height="70" fill="var(--night-3)" stroke="var(--rani)" strokeWidth="2" />
      <g className="a-beam" strokeLinecap="round" strokeWidth="4">
        <path d="M30 56 L178 30" stroke="var(--rani)" />
        <path d="M170 92 L22 40" stroke="var(--peacock)" style={{ animationDelay: '-0.7s' }} />
        <path d="M24 108 L176 76" stroke="var(--bulb)" style={{ animationDelay: '-1.3s' }} />
      </g>
      <g className="a-dodge">
        <circle cx="100" cy="84" r="8" fill="var(--chalk)" />
        <path d="M90 128 L94 96 H106 L110 128" fill="var(--rani)" />
        <circle className="a-blink-fast" cx="100" cy="104" r="3.5" fill="var(--bulb)" />
      </g>
    </>
  ),

  paintball: () => (
    <>
      <path d="M20 128 V96 Q20 80 36 80 H64 Q80 80 80 96 V128 Z" fill="var(--night-3)" {...S} strokeWidth={3} />
      <path d="M124 128 V70 Q124 54 140 54 H160 Q176 54 176 70 V128 Z" fill="var(--night-3)" {...S} strokeWidth={3} />
      {[
        ['var(--rani)', 152, 84, 0], ['var(--marigold)', 56, 100, -0.6], ['var(--peacock)', 140, 110, -1.2],
      ].map(([c, x, y, d], i) => (
        <g key={i}>
          <circle className="a-shot" cx="100" cy="40" r="5" fill={String(c)} style={{ animationDelay: `${d}s`, ['--tx' as string]: `${Number(x) - 100}px`, ['--ty' as string]: `${Number(y) - 40}px` }} />
          <path className="a-splat" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}
            d={`M${x} ${Number(y) - 12} q6 4 10 -2 q-1 8 6 10 q-7 3 -3 10 q-8 -3 -12 4 q-2 -8 -10 -6 q4 -6 -2 -12 q8 0 11 -4z`}
            fill={String(c)} />
        </g>
      ))}
    </>
  ),

  vr: () => (
    <>
      <g stroke="var(--peacock)" strokeWidth="1.5" opacity="0.6">
        <path d="M0 128 H200 M10 110 H190 M30 96 H170 M50 86 H150 M100 80 V128 M70 80 L30 128 M130 80 L170 128 M85 80 L70 128 M115 80 L130 128" />
      </g>
      <g className="a-float">
        <path d="M44 40 Q100 18 156 40" fill="none" stroke="var(--chalk)" strokeWidth="6" />
        <rect x="40" y="36" width="120" height="50" rx="20" fill="var(--chalk)" {...S} />
        <rect x="52" y="46" width="96" height="30" rx="14" fill="var(--ink)" />
        <ellipse className="a-glow" cx="78" cy="61" rx="14" ry="9" fill="var(--peacock)" />
        <ellipse className="a-glow" cx="122" cy="61" rx="14" ry="9" fill="var(--rani)" style={{ animationDelay: '-0.6s' }} />
      </g>
    </>
  ),

  ps5: () => (
    <>
      <rect x="34" y="4" width="132" height="76" rx="6" fill="var(--ink)" stroke="var(--chalk)" strokeWidth="4" />
      <g className="a-race">
        <rect x="44" y="56" width="112" height="14" fill="var(--night-3)" />
        <rect className="a-car-1" x="48" y="44" width="18" height="10" rx="3" fill="var(--rani)" />
        <rect className="a-car-2" x="48" y="58" width="18" height="10" rx="3" fill="var(--peacock)" />
      </g>
      <g className="a-rumble" style={{ transformOrigin: '100px 108px' }}>
        <path d="M60 96 Q60 86 72 86 H128 Q140 86 140 96 L150 122 Q152 130 142 128 L126 118 H74 L58 128 Q48 130 50 122 Z" fill="var(--chalk)" {...S} strokeWidth={3} />
        <circle cx="78" cy="102" r="5" fill="var(--ink)" />
        <circle cx="122" cy="98" r="3" fill="var(--rani)" /><circle cx="130" cy="104" r="3" fill="var(--peacock)" />
        <circle cx="114" cy="104" r="3" fill="var(--marigold)" /><circle cx="122" cy="110" r="3" fill="var(--bulb)" />
      </g>
    </>
  ),

  facepaint: () => (
    <>
      <ellipse cx="96" cy="68" rx="44" ry="54" fill="var(--skin)" {...S} />
      <circle cx="80" cy="60" r="4" fill="var(--ink)" /><circle cx="112" cy="60" r="4" fill="var(--ink)" />
      <path d="M84 92 Q96 100 108 92" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <path className="a-paint" pathLength="1" d="M64 66 Q74 50 84 70 M104 70 Q116 50 126 66" fill="none" stroke="var(--rani)" strokeWidth="5" strokeLinecap="round" />
      <path className="a-paint a-paint--2" pathLength="1" d="M70 34 L76 44 L86 38 L92 48 L100 36 L108 48 L114 38 L122 44 L126 34" fill="none" stroke="var(--peacock)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <g className="a-brush">
        <path d="M150 20 L128 68" stroke="var(--marigold)" strokeWidth="6" strokeLinecap="round" />
        <path d="M128 68 L124 78" stroke="var(--rani)" strokeWidth="7" strokeLinecap="round" />
      </g>
    </>
  ),

  food: () => (
    <>
      <g className="a-steam" fill="none" stroke="var(--chalk)" strokeWidth="3" strokeLinecap="round" opacity="0.8">
        <path d="M62 50 q-8 -10 0 -20 q8 -10 0 -20" />
        <path d="M100 46 q-8 -10 0 -20 q8 -10 0 -20" style={{ animationDelay: '-0.8s' }} />
        <path d="M138 50 q-8 -10 0 -20 q8 -10 0 -20" style={{ animationDelay: '-1.6s' }} />
      </g>
      <path d="M30 70 H170 Q164 100 132 104 H68 Q36 100 30 70 Z" fill="var(--ink)" stroke="var(--chalk)" strokeWidth="3" />
      <path d="M20 70 H44 M156 70 H180" stroke="var(--chalk)" strokeWidth="5" strokeLinecap="round" />
      <g className="a-sizzle">
        <path d="M58 70 L70 52 L82 70 Z" fill="var(--marigold)" {...S} strokeWidth={2.5} />
        <path d="M118 70 L130 52 L142 70 Z" fill="var(--marigold)" {...S} strokeWidth={2.5} />
      </g>
      <g className="a-spin" style={{ transformOrigin: '100px 62px' }}>
        <path d="M100 62 m-3 0 a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0 a12 12 0 1 1 -24 0" fill="none" stroke="var(--jalebi)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M50 104 L44 128 M150 104 L156 128" stroke="var(--chalk)" strokeWidth="4" strokeLinecap="round" />
      <Ground />
    </>
  ),
} satisfies Partial<Record<ArtKey, () => React.JSX.Element>>)

export function Art({ id, className }: { id: ArtKey; className?: string }) {
  const Scene = scenes[id]
  return (
    <svg className={`art art--${id}${className ? ' ' + className : ''}`} viewBox="0 -8 200 148" aria-hidden="true">
      <Scene />
    </svg>
  )
}
