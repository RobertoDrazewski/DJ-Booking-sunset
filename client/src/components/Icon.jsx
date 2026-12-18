const P = {
  sunset: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M5 9l2 2M19 9l-2 2M7 21h10',
  after: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z',
  fiesta: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  bodega: 'M7 3h10l-1 6a4 4 0 0 1-8 0zM12 13v7M8 21h8',
  finca: 'M5 19C5 9 11 5 20 4c0 10-5 15-13 15M5 21c2-6 5-9 9-11',
  casamiento: 'M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  empresa: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
  form: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  check: 'M4 12l5 5L20 6',
  instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01',
  headphones: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z',
  wave: 'M2 12h3l2-6 3 12 3-15 3 13 2-4h4',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  power: 'M13 2L4 14h7l-1 8 9-12h-7z',
  speaker: 'M7 3h10v18H7zM12 7h.01M12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  mixer: 'M4 5h16v14H4zM8 8v8M12 8v8M16 8v8M6.5 11h3M10.5 14h3M14.5 10h3',
  booth: 'M3 10h18M5 10v10M19 10v10M3 10l2-5h14l2 5',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
  tool: 'M14.7 6.3a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.7-8.7z',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}
