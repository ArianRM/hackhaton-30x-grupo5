// Line icons, 1.5px stroke (design system §6).
type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const IconHome = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
);
export const IconSpark = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></svg>
);
export const IconMap = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="8" r="2.5" /><circle cx="9" cy="18" r="2.5" /><path d="M8.3 7.2 15.6 7.6M7 8.3l1.4 7.3M16.6 10.1l-5.8 6.3" /></svg>
);
export const IconFlag = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
);
export const IconSearch = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
);
export const IconBell = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" /></svg>
);
export const IconCopy = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>
);
export const IconDownload = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
);
export const IconEdit = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m14.5 6.5 3 3M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11z" /></svg>
);
export const IconUpload = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" /></svg>
);
export const IconMail = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
);
export const IconThumbUp = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.3 20H7" /></svg>
);
export const IconThumbDown = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M7 13V4H4v9zM7 13l4 7a2 2 0 0 0 2-2v-4h5.5a2 2 0 0 0 2-2.3l-1.2-6A2 2 0 0 0 17.3 4H7" /></svg>
);
export const IconFile = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M6 3h8l4 4v14H6zM14 3v4h4" /></svg>
);
export const IconClose = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconUsers = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5A6.5 6.5 0 0 1 21.5 20" /></svg>
);
export const IconLock = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
export const IconArrowRight = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconCheck = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const IconCoins = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><ellipse cx="9" cy="7" rx="6" ry="2.5" /><path d="M3 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7M9 13.5v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4c0-1.4-2.7-2.5-6-2.5" /></svg>
);
export const IconTruck = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>
);
export const IconMegaphone = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M4 10v4h3l8 4V6L7 10zM18 9.5a3.5 3.5 0 0 1 0 5M8 14l1 5h2.5" /></svg>
);
export const IconHeadset = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-5 2" /></svg>
);
export const IconCube = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
);
export const IconBrain = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3 2 2 0 0 0 3-1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 2 2 0 0 1-3-1M9 9h1M14 9h1M9 15h1M14 15h1" /></svg>
);
export const IconArrowLeft = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
