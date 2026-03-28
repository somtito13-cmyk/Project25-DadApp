// Animated cartoon tutorial: How to Tie a Tie (Four-in-Hand Knot)
// Each step has an SVG cartoon with CSS animations

export const TIE_TUTORIAL = {
  id: 'tie-a-tie',
  title: 'How to Tie a Tie',
  lessonId: null, // standalone tutorial
  steps: [
    {
      title: 'Start Position',
      description: 'Drape the tie around your collar. Wide end on your right, hanging about 12 inches lower than the narrow end.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <!-- Collar -->
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Collar flaps -->
          <path d="M100,80 L120,110 L130,95" fill="#475569" stroke="#94A3B8" stroke-width="2"/>
          <path d="M200,80 L180,110 L170,95" fill="#475569" stroke="#94A3B8" stroke-width="2"/>
          <!-- Head circle -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <!-- Eyes -->
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <!-- Smile -->
          <path d="M140,58 Q150,66 160,58" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Narrow end (left, shorter) -->
          <g class="narrow-end">
            <rect x="130" y="105" width="16" height="150" rx="2" fill="#3B82F6" opacity="0.7"/>
            <rect x="133" y="245" width="10" height="20" rx="5" fill="#3B82F6" opacity="0.7"/>
          </g>
          <!-- Wide end (right, longer) -->
          <g class="wide-end">
            <rect x="154" y="105" width="22" height="220" rx="2" fill="#2563EB"/>
            <path d="M154,325 L165,345 L176,325" fill="#2563EB"/>
          </g>
          <!-- Labels -->
          <text x="70" y="180" fill="#94A3B8" font-size="11" font-family="sans-serif">Narrow</text>
          <text x="70" y="195" fill="#94A3B8" font-size="11" font-family="sans-serif">End</text>
          <line x1="95" y1="185" x2="130" y2="185" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4"/>
          <text x="195" y="180" fill="#F8FAFC" font-size="11" font-family="sans-serif">Wide</text>
          <text x="195" y="195" fill="#F8FAFC" font-size="11" font-family="sans-serif">End</text>
          <line x1="176" y1="185" x2="195" y2="185" stroke="#F8FAFC" stroke-width="1" stroke-dasharray="4"/>
          <!-- Arrow showing wide end is longer -->
          <line x1="220" y1="105" x2="220" y2="340" stroke="#F59E0B" stroke-width="2"/>
          <polygon points="215,340 220,355 225,340" fill="#F59E0B"/>
          <text x="228" y="230" fill="#F59E0B" font-size="10" font-family="sans-serif">12"</text>
          <text x="228" y="245" fill="#F59E0B" font-size="10" font-family="sans-serif">longer</text>
        </svg>
      `,
      css: `
        .wide-end { animation: pulseWide 2s ease-in-out infinite; }
        @keyframes pulseWide {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `,
    },
    {
      title: 'Cross Over',
      description: 'Cross the wide end over the narrow end, making an X shape just below your chin.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <path d="M140,58 Q150,66 160,58" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Narrow end (behind) -->
          <rect x="148" y="105" width="16" height="160" rx="2" fill="#3B82F6" opacity="0.5"/>
          <!-- Wide end crossing over -->
          <g class="cross-anim">
            <path d="M165,105 L165,140 Q165,145 155,150 L130,165 L130,340" fill="none" stroke="#2563EB" stroke-width="22" stroke-linecap="round" opacity="0.9"/>
            <path d="M119,340 L130,360 L141,340" fill="#2563EB"/>
          </g>
          <!-- X marker -->
          <circle cx="148" cy="148" r="15" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4" class="x-mark"/>
          <text x="170" y="142" fill="#F59E0B" font-size="12" font-family="sans-serif" class="x-mark">Cross</text>
          <text x="170" y="156" fill="#F59E0B" font-size="12" font-family="sans-serif" class="x-mark">here</text>
          <!-- Arrow showing direction -->
          <path d="M185,120 Q170,125 155,145" fill="none" stroke="#10B981" stroke-width="2" marker-end="url(#arrow)"/>
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8" fill="#10B981"/>
            </marker>
          </defs>
        </svg>
      `,
      css: `
        .cross-anim { animation: crossOver 2s ease-in-out infinite; }
        @keyframes crossOver {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-3px); }
        }
        .x-mark { animation: blink 1.5s ease-in-out infinite; }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `,
    },
    {
      title: 'Wrap Under',
      description: 'Bring the wide end underneath the narrow end from left to right.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <path d="M140,58 Q150,66 160,58" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Knot area background -->
          <ellipse cx="150" cy="150" rx="30" ry="20" fill="#1E3A5F" opacity="0.5"/>
          <!-- Wide end going under -->
          <g class="wrap-anim">
            <path d="M130,130 Q125,150 140,160 Q160,170 175,155 L175,340" fill="none" stroke="#2563EB" stroke-width="22" stroke-linecap="round"/>
            <path d="M164,340 L175,360 L186,340" fill="#2563EB"/>
          </g>
          <!-- Narrow end (visible in front at top) -->
          <rect x="145" y="105" width="14" height="50" rx="2" fill="#3B82F6" opacity="0.7"/>
          <!-- Direction arrow -->
          <path d="M120,155 Q135,175 170,155" fill="none" stroke="#10B981" stroke-width="2.5" stroke-dasharray="6" class="arrow-anim"/>
          <text x="125" y="190" fill="#10B981" font-size="12" font-family="sans-serif">Under &amp; around</text>
        </svg>
      `,
      css: `
        .wrap-anim { animation: wrapPulse 2.5s ease-in-out infinite; }
        @keyframes wrapPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
        .arrow-anim { animation: dashMove 1.5s linear infinite; }
        @keyframes dashMove {
          to { stroke-dashoffset: -24; }
        }
      `,
    },
    {
      title: 'Cross Over Again',
      description: 'Bring the wide end back across the front of the narrow end, from right to left.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <path d="M140,58 Q150,66 160,58" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Knot forming -->
          <ellipse cx="150" cy="145" rx="25" ry="18" fill="#1E3A8A" opacity="0.6"/>
          <!-- Narrow end behind -->
          <rect x="146" y="105" width="14" height="40" rx="2" fill="#3B82F6" opacity="0.4"/>
          <!-- Wide end crossing front -->
          <g class="cross-front">
            <path d="M170,135 Q155,145 135,150 L135,340" fill="none" stroke="#2563EB" stroke-width="24" stroke-linecap="round"/>
            <path d="M123,340 L135,360 L147,340" fill="#2563EB"/>
          </g>
          <!-- Layer indicator -->
          <text x="80" y="155" fill="#F59E0B" font-size="11" font-family="sans-serif">Front</text>
          <line x1="103" y1="152" x2="127" y2="152" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="4"/>
          <!-- Arrow -->
          <path d="M180,138 Q160,130 138,148" fill="none" stroke="#10B981" stroke-width="2.5" marker-end="url(#arr2)"/>
          <defs>
            <marker id="arr2" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8" fill="#10B981"/>
            </marker>
          </defs>
        </svg>
      `,
      css: `
        .cross-front { animation: slideFront 2s ease-in-out infinite; }
        @keyframes slideFront {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-4px); }
        }
      `,
    },
    {
      title: 'Pull Through the Loop',
      description: 'Bring the wide end up through the loop around your neck from underneath.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <path d="M142,55 L158,55" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Neck loop highlighted -->
          <path d="M130,105 Q150,95 170,105" fill="none" stroke="#F59E0B" stroke-width="3" stroke-dasharray="6" class="loop-glow"/>
          <text x="175" y="100" fill="#F59E0B" font-size="11" font-family="sans-serif" class="loop-glow">Loop</text>
          <!-- Knot area -->
          <ellipse cx="150" cy="148" rx="25" ry="20" fill="#1E3A8A" opacity="0.5"/>
          <!-- Wide end going UP -->
          <g class="pull-up">
            <path d="M150,165 L150,110" fill="none" stroke="#2563EB" stroke-width="22" stroke-linecap="round"/>
          </g>
          <!-- Big UP arrow -->
          <polygon points="140,115 150,95 160,115" fill="#10B981" class="up-arrow"/>
          <text x="170" y="135" fill="#10B981" font-size="14" font-weight="bold" font-family="sans-serif">UP!</text>
        </svg>
      `,
      css: `
        .pull-up { animation: moveUp 1.5s ease-in-out infinite; }
        @keyframes moveUp {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .up-arrow { animation: bounceUp 1s ease-in-out infinite; }
        @keyframes bounceUp {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        .loop-glow { animation: glow 1.5s ease-in-out infinite; }
        @keyframes glow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `,
    },
    {
      title: 'Slide Through the Knot',
      description: 'Now slide the wide end down through the front knot you just made. Pull it down gently.',
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <path d="M142,55 L158,55" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
          <!-- Knot (front layer) -->
          <path d="M135,130 Q150,120 165,130 Q165,155 150,160 Q135,155 135,130Z" fill="#1E3A8A" stroke="#2563EB" stroke-width="2"/>
          <!-- Wide end threading down through knot -->
          <g class="slide-down">
            <rect x="141" y="140" width="18" height="200" rx="2" fill="#2563EB"/>
            <path d="M141,340 L150,358 L159,340" fill="#2563EB"/>
          </g>
          <!-- Arrow pointing down through knot -->
          <line x1="150" y1="125" x2="150" y2="170" stroke="#10B981" stroke-width="2.5" stroke-dasharray="6" class="dash-down"/>
          <polygon points="144,168 150,180 156,168" fill="#10B981" class="arrow-down"/>
          <!-- Label -->
          <text x="175" y="150" fill="#10B981" font-size="12" font-family="sans-serif">Through</text>
          <text x="175" y="165" fill="#10B981" font-size="12" font-family="sans-serif">the knot</text>
        </svg>
      `,
      css: `
        .slide-down { animation: slideDown 2s ease-in-out infinite; }
        @keyframes slideDown {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(5px); }
        }
        .dash-down { animation: dashFlow 1s linear infinite; }
        @keyframes dashFlow {
          to { stroke-dashoffset: -24; }
        }
        .arrow-down { animation: bounceDown 1s ease-in-out infinite; }
        @keyframes bounceDown {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(4px); }
        }
      `,
    },
    {
      title: 'Tighten & Adjust',
      description: "Hold the narrow end and slide the knot up to your collar. The tip of the tie should hit your belt buckle. You did it! 💪",
      svg: `
        <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
          <!-- Body/Shirt -->
          <rect x="100" y="80" width="100" height="280" rx="8" fill="#334155" stroke="#475569" stroke-width="2"/>
          <path d="M100,80 L130,120 L150,105 L170,120 L200,80" fill="none" stroke="#94A3B8" stroke-width="3"/>
          <!-- Collar flaps over tie -->
          <path d="M100,80 L125,115 L135,100" fill="#475569" stroke="#94A3B8" stroke-width="2"/>
          <path d="M200,80 L175,115 L165,100" fill="#475569" stroke="#94A3B8" stroke-width="2"/>
          <!-- Head -->
          <circle cx="150" cy="50" r="35" fill="#F59E0B" stroke="#D97706" stroke-width="2"/>
          <circle cx="140" cy="45" r="3" fill="#0F172A"/>
          <circle cx="160" cy="45" r="3" fill="#0F172A"/>
          <!-- Big smile! -->
          <path d="M138,56 Q150,68 162,56" fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Finished tie - clean triangle knot -->
          <path d="M140,108 L150,100 L160,108 L160,120 L140,120Z" fill="#1D4ED8" stroke="#2563EB" stroke-width="1.5"/>
          <!-- Tie body -->
          <g class="finished-tie">
            <rect x="142" y="120" width="16" height="180" rx="1" fill="#2563EB"/>
            <path d="M142,300 L150,318 L158,300" fill="#2563EB"/>
          </g>
          <!-- Belt line -->
          <rect x="100" y="310" width="100" height="8" rx="2" fill="#78716C"/>
          <rect x="145" y="308" width="10" height="12" rx="1" fill="#A8A29E"/>
          <!-- Target line showing tie hits belt -->
          <line x1="170" y1="318" x2="200" y2="318" stroke="#10B981" stroke-width="1.5" stroke-dasharray="4"/>
          <text x="205" y="322" fill="#10B981" font-size="10" font-family="sans-serif">Belt line ✓</text>
          <!-- Celebration sparkles -->
          <text x="60" y="120" font-size="20" class="sparkle1">✨</text>
          <text x="220" y="100" font-size="18" class="sparkle2">⭐</text>
          <text x="75" y="200" font-size="16" class="sparkle3">✨</text>
          <text x="210" y="220" font-size="20" class="sparkle1">💪</text>
        </svg>
      `,
      css: `
        .finished-tie { animation: tieGlow 2s ease-in-out infinite; }
        @keyframes tieGlow {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.2); }
        }
        .sparkle1 { animation: sparkle 1.5s ease-in-out infinite; }
        .sparkle2 { animation: sparkle 1.5s ease-in-out infinite 0.3s; }
        .sparkle3 { animation: sparkle 1.5s ease-in-out infinite 0.6s; }
        @keyframes sparkle {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `,
    },
  ],
};
