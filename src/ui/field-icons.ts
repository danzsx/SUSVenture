// Silhuetas desenhadas na malha de 16 pixels do jogo.
const paths = {
  visits: 'M6 1h5v2h3v12H2V3h4z M7 3v2h3V3z M5 8v1h6V8z M5 11v1h4v-1z',
  route: 'M1 2h5v5H4v3h5v2H2V7H1z M11 8h4v6h-4v-2H9v-2h2z M7 3h2v2H7z M10 3h3v3h-2V5h-1z',
  missions: 'M3 1h2v1h8v2h2v6h-7V9H5v6H3z M6 4v3h3v1h3V5H9V4z',
  house: 'M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H3V9H1z M6 10v5h3v-5z',
  yard: 'M1 2h6v2h2v4h1V6h4V4h2v5h-2v2h-4v4H8V9H5V8H3V6H1z',
  chart: 'M1 3h5v1h3V3h6v11H9v1H7v-1H1z M3 5v7h4V6H5V5z M9 6v6h4V5h-2v1z',
  sync: 'M2 5h2V3h7V1h2v2h2v5H9V6h2V5H5v2H2z M14 11h-2v2H5v2H3v-2H1V8h6v2H5v1h6V9h3z',
  menu: 'M2 3h12v2H2z M2 7h12v2H2z M2 11h12v2H2z',
  check: 'M1 8h2V6h2v2h2v2h2V8h2V6h2V4h2v4h-2v2h-2v2H9v2H6v-2H4v-2H1z',
  arrow: 'M7 2h2v2h2v2h2v4h-2v2H9v2H7v-3h2V9H1V7h8V5H7z',
  alert: 'M7 1h2v2h2v4h2v3h2v4H1v-4h2V7h2V3h2z M7 5v4h2V5z M7 11v2h2v-2z',
} as const;

export function fieldIcon(name: keyof typeof paths): string {
  return `<svg class="field-icon" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${paths[name]}"/></svg>`;
}

// Vinheta da microárea: telhados de barro, caixa-d’água e sol de fim de tarde.
export const streetPrint = `<svg class="street-print" viewBox="0 0 112 42" aria-hidden="true" shape-rendering="crispEdges">
<path fill="#ffd15c" d="M77 3h8v2h3v3h2v6h-2v3h-3v2h-8v-2h-3v-3h-2V8h2V5h3z"/>
<path fill="#529980" d="M0 24h8v-4h11v4h7v-9h5v-4h9v4h4v9h11v-4h6v-3h6v4h8v4h11v-5h8v-7h10v5h8v24H0z"/>
<path fill="#194d44" d="M0 31h10v-4h9v4h11v-8h4v-4h12v4h5v9h10v-5h8v-8h15v8h5v6h9v-6h14v15H0z"/>
<path fill="#133833" d="M0 36h13v-4h12v4h8v-5h6v-4h11v4h6v6h10v-5h5v-3h12v3h7v5h22v5H0z"/>
<path fill="#a3e6c2" d="M16 8h5V6h8v2h6v2H13V9h3z"/>
<path fill="#7ec4a8" d="M3 31h22v10H3z M40 27h2v-5h6v5h2v14H39z M57 29h18v12H57z"/>
<path fill="#db8758" d="M1 31h2v-2h3v-2h14v1h3v2h3v2H1z M55 29h2v-2h2v-2h12v1h3v2h3v2H55z"/>
<path fill="#f0dcc5" d="M5 33h4v4H5z M43 28h4v3h-4z M60 32h4v4h-4z M68 32h4v4h-4z"/>
<path fill="#194d44" d="M12 33h6v8h-6z M43 33h4v8h-4z M65 34h2v7h-2z"/>
<path fill="#267361" d="M29 34h4v-5h3v-2h4v2h1v5h-2v2H29z M86 32h4v-6h2v-3h10v2h5v4h3v5H86z"/>
<path fill="#b882d6" d="M88 29h3v-5h2v-3h4v-1h4v2h4v3h3v4h-4v2h-5v-1h-5v2h-6z"/>
<path fill="#d9bca3" d="M33 36h2v5h-2z M97 31h2v10h-2z"/>
<path fill="#122a47" d="M79 18h2v22h-2z M76 20h8v1h-8z M79 19h-8v1h8z M63 18h8v1h-8z"/>
<path fill="#c9ab93" d="M0 40h112v1H0z"/>
</svg>`;
