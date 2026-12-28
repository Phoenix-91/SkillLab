const paths = {
  flag: 'M2 1h2v1h5v1h5v7H9V9H4v6H2z',
  medal:
    'M2 1h4v2h1v2H5V4H4V3H2zm8 0h4v2h-2v1h-1v1H9V3h1zM5 6h6v1h2v6h-2v2H5v-2H3V7h2zm2 2v1H5v2h2v2h2v-2h2V9H9V8z',
  trophy:
    'M4 1h8v2h3v5h-2v2h-3v1H9v2h3v2H4v-2h3v-2H6v-1H3V8H1V3h3zm0 4H3v2h1v1h1V7H4zm8 0v2h-1v1h1V7h1V5z',
  user: 'M5 1h6v1h1v6h-2v1H6V8H4V2h1zM4 10h8v1h2v2h1v2H1v-2h1v-2h2z',
  mic: 'M6 1h4v1h1v6h-1v1H6V8H5V2h1zM2 6h2v3h1v1h6V9h1V6h2v4h-1v1h-2v1H9v2h2v1H5v-1h2v-2H5v-1H3v-1H2z',
  camera: 'M1 3h10v4h1V6h1V5h2v7h-2v-1h-1v-1h-1v3H1z',
  send: 'M1 7h2V6h2V5h2V4h2V3h2V2h2V1h2v4h-1v4h-1v4h-1v2h-2v-2H8v-2H6v3H4V9H1zm4 1h3V7h2V6h2V5H9v1H7v1H5z',
  chat: 'M1 2h14v10H7v1H6v1H4v-2H1zm2 2v6h10V4zm1 2h8v2H4z',
  star: 'M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z',
};
export function PixelIcon({ name, off = false }) {
  return (
    <svg
      className="pixel-icon"
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fillRule="evenodd" d={paths[name] || paths.star} />
      {off && <path d="M1 1L15 15" stroke="var(--danger)" strokeWidth="2" />}
    </svg>
  );
}
