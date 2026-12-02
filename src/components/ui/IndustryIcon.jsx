const paths = {
  PHM: <path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" />,
  AIR: <path d="m21 3-8 8-9-3-2 2 8 4-3 3-3-.5-1.5 1.5L7 21l3-4 4-3 4 8 2-2-3-9z" />,
  ACC: <path d="M5 3h14a2 2 0 0 1 2 2v16h-5v-6h-8v6H3V5a2 2 0 0 1 2-2zm3 4v3h3V7H8zm5 0v3h3V7h-3z" />,
  TRV: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.7 5.3-2.8 6.6-6.6 2.8 2.8-6.6 6.6-2.8z" fillRule="evenodd" />,
  DLV: <><path d="M2 5h12a2 2 0 0 1 2 2v2h3l3 4v5h-3.1a3 3 0 0 0-5.8 0H10a3 3 0 0 0-5.8 0H2V5z" /><circle cx="7" cy="19" r="2" /><circle cx="16" cy="19" r="2" /></>,
  PRF: <path d="M3 4h18v5a3 3 0 0 0 0 6v5H3v-5a3 3 0 0 0 0-6V4zm8 2v2h2V6h-2zm0 4v4h2v-4h-2zm0 6v2h2v-2h-2z" fillRule="evenodd" />,
};

const aliases = {
  PHARMA: "PHM",
  ACCOMMODATION: "ACC",
  TRAVEL: "TRV",
  DELIVERY: "DLV",
  CULTURE: "PRF",
};

export default function IndustryIcon({ code }) {
  const key = aliases[code] || code;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {paths[key] || <path d="M4 4h16v16H4z" />}
    </svg>
  );
}
