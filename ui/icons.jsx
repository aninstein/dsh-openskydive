import React from 'react'

const paths = {
  plane:'M21 3c-1-1-2.4-.2-3.3.7L13 8.4 4.1 6.7 2 8.8l7.3 3.9-4 4-2.4-.4-1.2 1.3 3.3 1.5 1.5 3.2 1.3-1.2-.4-2.4 4-4 3.9 7.3 2.1-2.1-1.7-8.9 4.7-4.7C21.3 5.4 22 4 21 3Z',
  wave:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',
  close:'m6 6 12 12M6 18 18 6',
  plus:'M12 5v14M5 12h14',
  bolt:'m13 2-9 12h7l-1 8 10-13h-8z',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  pause:'M8 5v14m8-14v14',
  play:'M6 4v16l14-8z',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  retry:'M3 12a9 9 0 1 1 2 6M3 5v7h7',
  trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  gear:'M3 7h5m5 0h8m-18 10h9m5 0h4M8 4v6h5V4zM12 14v6h5v-6z',
  check:'m4 12 5 5L20 6',
  back:'M20 12H4m7-7-7 7 7 7'
}
export function Icon({name,size=17}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
