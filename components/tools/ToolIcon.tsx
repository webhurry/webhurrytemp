import React from "react";
import { cn } from "@/lib/utils";

function FoldedDoc({
  fill,
  foldFill,
  x = 8,
  y = 4,
  w = 22,
  h = 28,
}: {
  fill: string;
  foldFill: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}) {
  const fold = 7;
  return (
    <g>
      <path
        d={`M${x} ${y + 3} A3 3 0 0 1 ${x + 3} ${y} H${x + w - fold} L${x + w} ${y + fold} V${y + h - 3} A3 3 0 0 1 ${x + w - 3} ${y + h} H${x + 3} A3 3 0 0 1 ${x} ${y + h - 3} Z`}
        fill={fill}
      />
      <path d={`M${x + w - fold} ${y} L${x + w} ${y + fold} H${x + w - fold} Z`} fill={foldFill} />
    </g>
  );
}

function MiniPhotoCard({
  frameFill = "#F59E0B",
  skyFill = "#FEF3C7",
  hillFill = "#10B981",
  sunFill = "#F97316",
  x = 6,
  y = 7,
  w = 26,
  h = 22,
}: {
  frameFill?: string;
  skyFill?: string;
  hillFill?: string;
  sunFill?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={frameFill} />
      <rect x={x + 2.5} y={y + 2.5} width={w - 5} height={h - 5} rx="2" fill={skyFill} />
      <circle cx={x + 7.5} cy={y + 7.5} r="2.2" fill={sunFill} />
      <path
        d={`M${x + 2.5} ${y + h - 2.5} L${x + w * 0.42} ${y + h * 0.48} L${x + w * 0.65} ${y + h * 0.7} L${x + w * 0.8} ${y + h * 0.56} L${x + w - 2.5} ${y + h - 2.5} Z`}
        fill={hillFill}
      />
    </g>
  );
}

function renderCustomToolLogo(key: string): React.ReactNode {
  switch (key) {
    case "merge-pdf":
      return (
        <>
          <FoldedDoc fill="#FB7185" foldFill="#FFE4E6" x={5} y={4} w={19} h={24} />
          <FoldedDoc fill="#EF4444" foldFill="#FECACA" x={15} y={10} w={19} h={24} />
          <circle cx="15" cy="27" r="7.5" fill="#073BFA" />
          <path d="M12 27h6M15 24l3 3-3 3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "split-pdf":
      return (
        <>
          <rect x="4" y="6" width="12" height="25" rx="2.5" fill="#EF4444" />
          <rect x="24" y="6" width="12" height="25" rx="2.5" fill="#0EA5E9" />
          <path d="M20 4v32" stroke="#33333B" strokeWidth="2" strokeDasharray="3 2.5" strokeLinecap="round" />
          <circle cx="15" cy="30" r="2.8" fill="#fff" stroke="#33333B" strokeWidth="2" />
          <circle cx="25" cy="30" r="2.8" fill="#fff" stroke="#33333B" strokeWidth="2" />
          <path d="M16.5 27.5l7.5-14M23.5 27.5l-7.5-14" stroke="#33333B" strokeWidth="2.1" strokeLinecap="round" />
        </>
      );

    case "compress-pdf":
    case "reduce-pdf-size-kb":
      return (
        <>
          <FoldedDoc fill="#10B981" foldFill="#A7F3D0" x={11} y={7} w={18} h={27} />
          <path d="M3 20h6.5M7 16.5l3 3.5-3 3.5" stroke="#065F46" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M37 20h-6.5M33 16.5l-3 3.5 3 3.5" stroke="#065F46" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 3v6.5M17 7l3 3 3-3" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          {key === "reduce-pdf-size-kb" && (
            <rect x="13" y="25" width="14" height="7.5" rx="2" fill="#33333B" />
          )}
          {key === "reduce-pdf-size-kb" && (
            <text x="20" y="30.8" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="800" fontFamily="sans-serif">
              KB
            </text>
          )}
        </>
      );

    case "rotate-pdf":
      return (
        <>
          <g transform="rotate(-7 20 20)">
            <FoldedDoc fill="#8B5CF6" foldFill="#DDD6FE" x={12} y={10} w={16} h={20} />
          </g>
          <path
            d="M31 28.5A14 14 0 1 1 30.8 11.2"
            stroke="#087BFA"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M25.8 11.8l5.4-.2-.4-5.4"
            stroke="#087BFA"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case "reorder-pdf-pages":
      return (
        <>
          <rect x="6" y="5" width="18" height="22" rx="3" fill="#6366F1" />
          <rect x="15" y="12" width="18" height="22" rx="3" fill="#38BDF8" />
          <path d="M12 14l4-4 4 4M16 10v10" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 25l4 4 4-4M25 29V19" stroke="#33333B" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "delete-pdf-pages":
      return (
        <>
          <FoldedDoc fill="#CBD5E1" foldFill="#F1F5F9" x={7} y={5} w={20} h={26} />
          <FoldedDoc fill="#F43F5E" foldFill="#FFE4E6" x={12} y={8} w={20} h={26} />
          <circle cx="29" cy="29" r="7" fill="#33333B" />
          <path d="M26 26l6 6M32 26l-6 6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case "extract-pdf-pages":
      return (
        <>
          <FoldedDoc fill="#7C3AED" foldFill="#DDD6FE" x={5} y={8} w={18} h={25} />
          <FoldedDoc fill="#10B981" foldFill="#A7F3D0" x={16} y={5} w={19} h={25} />
          <path d="M21 19h8M26 15l3.5 4-3.5 4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "duplicate-pdf-pages":
      return (
        <>
          <rect x="6" y="5" width="18" height="23" rx="3" fill="#A855F7" />
          <FoldedDoc fill="#6366F1" foldFill="#C7D2FE" x={13} y={10} w={19} h={24} />
          <circle cx="28" cy="29" r="6.5" fill="#22C55E" />
          <path d="M28 26v6M25 29h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case "crop-pdf":
      return (
        <>
          <FoldedDoc fill="#E0E7FF" foldFill="#C7D2FE" x={11} y={10} w={18} h={20} />
          <rect x="14" y="15" width="12" height="10" rx="1.5" fill="#F97316" />
          <path d="M8.5 4V31.5H36M4 8.5H31.5V36" stroke="#4F46E5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "resize-pdf":
      return (
        <>
          <FoldedDoc fill="#0EA5E9" foldFill="#BAE6FD" x={7} y={5} w={26} h={30} />
          <path d="M13 27L27 13M21 13h6v6M19 27h-6v-6" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "add-page-numbers":
      return (
        <>
          <FoldedDoc fill="#0D9488" foldFill="#99F6E4" x={7} y={5} w={22} h={28} />
          <path d="M12 14h10M12 19h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          <rect x="21" y="23" width="14" height="12" rx="4" fill="#F97316" />
          <text x="28" y="31.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            #1
          </text>
        </>
      );

    case "add-watermark":
      return (
        <>
          <FoldedDoc fill="#7C3AED" foldFill="#DDD6FE" x={8} y={5} w={22} h={29} />
          <path d="M13 21.5h12M13 26h8" stroke="#C4B5FD" strokeWidth="2" strokeLinecap="round" />
          <circle cx="28" cy="27" r="7" fill="#38BDF8" />
          <path
            d="M28 22.8l1.2 2.8 3 .4-2.2 2 .5 3-2.5-1.5-2.5 1.5.5-3-2.2-2 3-.4Z"
            fill="#FDE047"
          />
        </>
      );

    case "pdf-metadata-editor":
      return (
        <>
          <FoldedDoc fill="#4F46E5" foldFill="#C7D2FE" x={7} y={5} w={21} h={28} />
          <path d="M21 18h10l5 6-5 6H21a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" fill="#F59E0B" />
          <circle cx="24" cy="24" r="1.8" fill="#fff" />
        </>
      );

    case "flatten-pdf":
      return (
        <>
          <rect x="6" y="8" width="24" height="18" rx="3" fill="#38BDF8" />
          <rect x="9" y="13" width="24" height="18" rx="3" fill="#073BFA" />
          <circle cx="29" cy="28" r="6.5" fill="#22C55E" />
          <path d="M26 28l2 2.2 4.2-4.2" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "repair-pdf":
      return (
        <>
          <FoldedDoc fill="#0284C7" foldFill="#BAE6FD" x={7} y={5} w={22} h={29} />
          <circle cx="28" cy="27" r="8" fill="#F59E0B" />
          <g transform="translate(28 27) rotate(-45)">
            <rect x="-5.5" y="-1.4" width="7.2" height="2.8" rx="1.4" fill="#33333B" />
            <circle cx="3" cy="0" r="2.7" fill="#33333B" />
            <rect x="2.6" y="-1.1" width="3.5" height="2.2" fill="#F59E0B" />
          </g>
        </>
      );

    case "protect-pdf":
      return (
        <>
          <FoldedDoc fill="#1D4ED8" foldFill="#BFDBFE" x={7} y={5} w={21} h={28} />
          <rect x="19" y="21" width="15" height="13" rx="3" fill="#F59E0B" />
          <path d="M22.5 21v-3a4 4 0 0 1 8 0v3" stroke="#33333B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="26.5" cy="27.5" r="1.8" fill="#33333B" />
        </>
      );

    case "unlock-pdf":
      return (
        <>
          <FoldedDoc fill="#059669" foldFill="#A7F3D0" x={7} y={5} w={21} h={28} />
          <rect x="19" y="21" width="15" height="13" rx="3" fill="#FBBF24" />
          <path d="M22.5 21v-4a4 4 0 0 1 8 0" stroke="#33333B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="26.5" cy="27.5" r="1.8" fill="#33333B" />
        </>
      );

    case "pdf-health-checker":
      return (
        <>
          <FoldedDoc fill="#087BFA" foldFill="#BAE6FD" x={8} y={5} w={24} h={30} />
          <path d="M11 22h5l2.5-6 3.5 11 2.5-5H30" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "redact-pdf":
      return (
        <>
          <FoldedDoc fill="#E2E8F0" foldFill="#CBD5E1" x={8} y={5} w={23} h={29} />
          <rect x="12" y="13" width="15" height="4" rx="1" fill="#33333B" />
          <rect x="12" y="20" width="11" height="4" rx="1" fill="#33333B" />
          <rect x="12" y="27" width="14" height="3.5" rx="1" fill="#F43F5E" />
        </>
      );

    case "sign-pdf":
      return (
        <>
          <FoldedDoc fill="#073BFA" foldFill="#93C5FD" x={7} y={5} w={22} h={29} />
          <path d="M11 26c2.5-3.5 4.5 2 6.5-.5s3-3 5-1" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M22 22l10-10 3.5 3.5-10 10-4.5 1 1-4.5Z" fill="#F59E0B" />
        </>
      );

    case "pdf-to-jpg":
    case "pdf-to-png":
    case "pdf-to-webp":
      return (
        <>
          <FoldedDoc fill="#EF4444" foldFill="#FECACA" x={5} y={4} w={17} h={22} />
          <MiniPhotoCard
            frameFill={key === "pdf-to-png" ? "#087BFA" : key === "pdf-to-webp" ? "#10B981" : "#F59E0B"}
            x={14}
            y={14}
            w={22}
            h={19}
          />
        </>
      );

    case "pdf-to-text":
      return (
        <>
          <FoldedDoc fill="#EF4444" foldFill="#FECACA" x={5} y={4} w={17} h={22} />
          <rect x="16" y="14" width="19" height="21" rx="3" fill="#0EA5E9" />
          <path d="M20 20h11M20 24.5h11M20 29h7" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
        </>
      );

    case "pdf-to-html":
      return (
        <>
          <FoldedDoc fill="#EF4444" foldFill="#FECACA" x={5} y={4} w={17} h={22} />
          <rect x="14" y="15" width="22" height="18" rx="4" fill="#0284C7" />
          <path d="M21 21l-3 3 3 3M29 21l3 3-3 3M26 19l-2 10" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "image-to-pdf":
      return (
        <>
          <MiniPhotoCard frameFill="#F59E0B" x={5} y={5} w={21} h={18} />
          <FoldedDoc fill="#EF4444" foldFill="#FECACA" x={16} y={13} w={19} h={23} />
          <text x="25.5" y="28" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            PDF
          </text>
        </>
      );

    case "text-to-pdf":
      return (
        <>
          <FoldedDoc fill="#10B981" foldFill="#A7F3D0" x={7} y={5} w={22} h={29} />
          <text x="16" y="23" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="Georgia, serif">
            T
          </text>
          <rect x="20" y="24" width="14" height="9" rx="2.5" fill="#EF4444" />
          <text x="27" y="30.5" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="800" fontFamily="sans-serif">
            PDF
          </text>
        </>
      );

    case "compress-image":
      return (
        <>
          <MiniPhotoCard frameFill="#10B981" x={7} y={8} w={26} h={22} />
          <path d="M3 19h7M8 16l2.5 3-2.5 3M37 19h-7M32 16l-2.5 3 2.5 3" stroke="#073BFA" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "resize-image":
      return (
        <>
          <MiniPhotoCard frameFill="#087BFA" x={6} y={8} w={28} h={24} />
          <path d="M14 26L26 14M21 14h5v5M19 26h-5v-5" stroke="#33333B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "crop-image":
      return (
        <>
          <MiniPhotoCard frameFill="#F59E0B" x={10} y={10} w={20} h={20} />
          <path d="M8.5 4V31.5H36M4 8.5H31.5V36" stroke="#E11D48" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "convert-image":
      return (
        <>
          <MiniPhotoCard frameFill="#F59E0B" x={4} y={5} w={20} h={17} />
          <MiniPhotoCard frameFill="#087BFA" x={16} y={17} w={20} h={17} />
          <path d="M27 7a7 7 0 0 1 6 6" stroke="#10B981" strokeWidth="2.3" strokeLinecap="round" />
        </>
      );

    case "remove-background":
      return (
        <>
          <MiniPhotoCard frameFill="#8B5CF6" x={5} y={7} w={26} h={24} />
          <rect x="21" y="21" width="13" height="13" rx="3" fill="#fff" stroke="#073BFA" strokeWidth="2" />
          <rect x="23" y="23" width="4.5" height="4.5" fill="#CBD5E1" />
          <rect x="27.5" y="27.5" width="4.5" height="4.5" fill="#CBD5E1" />
        </>
      );

    case "rotate-image":
      return (
        <>
          <MiniPhotoCard frameFill="#087BFA" x={6} y={9} w={24} h={21} />
          <path d="M29 12a9 9 0 0 1 5 8M31 15l3-3-3-3" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "watermark-remover":
      return (
        <>
          <FoldedDoc fill="#0EA5E9" foldFill="#BAE6FD" x={6} y={5} w={23} h={29} />
          <rect x="20" y="21" width="14" height="10" rx="3" fill="#EF4444" transform="rotate(-18 27 26)" />
          <path d="M23 26h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case "reduce-image-size-kb":
      return (
        <>
          <MiniPhotoCard frameFill="#059669" x={7} y={6} w={26} h={21} />
          <rect x="12" y="24" width="16" height="10" rx="3" fill="#073BFA" />
          <text x="20" y="31.5" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            KB ↓
          </text>
        </>
      );

    case "passport-photo-resizer":
      return (
        <>
          <rect x="7" y="4" width="26" height="32" rx="4" fill="#F97316" />
          <rect x="10" y="7" width="20" height="26" rx="2.5" fill="#EFF6FF" />
          <circle cx="20" cy="15.5" r="4" fill="#073BFA" />
          <path d="M13.5 27.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" fill="#087BFA" />
          <circle cx="30" cy="30" r="5" fill="#16A34A" />
          <path d="M28 30l1.5 1.5 3-3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "signature-resizer":
      return (
        <>
          <rect x="5" y="9" width="30" height="22" rx="4" fill="#FB923C" />
          <rect x="7.5" y="11.5" width="25" height="17" rx="2" fill="#FFFBEB" />
          <path d="M11 23c3-6 5 3 8-2s4-4 7 1" stroke="#073BFA" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    case "photo-signature-merger":
      return (
        <>
          <rect x="5" y="6" width="30" height="28" rx="4" fill="#EA580C" />
          <rect x="8" y="9" width="10" height="13" rx="2" fill="#EFF6FF" />
          <circle cx="13" cy="13.5" r="2.2" fill="#073BFA" />
          <path d="M9.5 20.5c0-1.8 1.5-3 3.5-3s3.5 1.2 3.5 3" fill="#087BFA" />
          <rect x="20" y="9" width="12" height="13" rx="2" fill="#FFFBEB" />
          <path d="M22 17c1.8-3 3 1.5 4.8-1s2.2-2 3.5.5" stroke="#073BFA" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="25" width="24" height="5" rx="1.5" fill="#FFFFFF" />
        </>
      );

    case "certificates-to-pdf":
      return (
        <>
          <rect x="5" y="7" width="30" height="23" rx="4" fill="#F59E0B" />
          <rect x="8" y="10" width="24" height="17" rx="2" fill="#FFFBEB" />
          <path d="M12 15h10M12 19h8" stroke="#33333B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="27" cy="23" r="6" fill="#EF4444" />
          <path d="M24.5 28l-1.5 6 4-2 4 2-1.5-6" fill="#F97316" />
        </>
      );

    case "exam-form-pdf-maker":
      return (
        <>
          <path d="M4 11a3 3 0 0 1 3-3h9l3 3h14a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V11Z" fill="#073BFA" />
          <rect x="9" y="16" width="8" height="10" rx="1.5" fill="#FBBF24" />
          <rect x="19" y="16" width="12" height="4" rx="1.5" fill="#38BDF8" />
          <rect x="19" y="22" width="12" height="4" rx="1.5" fill="#FB7185" />
        </>
      );

    case "hindi-ocr":
      return (
        <>
          <rect x="5" y="5" width="30" height="30" rx="5" fill="#0EA5E9" />
          <rect x="8" y="8" width="24" height="24" rx="3" fill="#F0F9FF" />
          <text x="20" y="23.5" textAnchor="middle" fill="#073BFA" fontSize="15" fontWeight="800" fontFamily="sans-serif">
            अ
          </text>
          <path d="M10 27.5h20" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    case "hindi-pdf-text":
    case "hindi-pdf-text-extractor":
      return (
        <>
          <FoldedDoc fill="#0284C7" foldFill="#BAE6FD" x={6} y={4} w={22} h={29} />
          <text x="17" y="24" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800" fontFamily="sans-serif">
            अ
          </text>
          <circle cx="29" cy="28" r="7" fill="#10B981" />
          <path d="M26 28h6M29.5 25l3 3-3 3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "drive-search":
      return (
        <>
          <path d="M14.5 6h10l9 15.5-5 8.5h-10l9-15.5Z" fill="#FBBF24" />
          <path d="M14.5 6L5.5 21.5l5 8.5 9-15.5Z" fill="#22C55E" />
          <path d="M10.5 30h18l5-8.5H15.5Z" fill="#087BFA" />
          <circle cx="27.5" cy="27.5" r="7" fill="#fff" stroke="#33333B" strokeWidth="2.4" />
          <circle cx="27.5" cy="27.5" r="3.2" fill="#E0F2FE" />
          <path d="M32.5 32.5L36.5 36.5" stroke="#33333B" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );

    case "ai-content-detector":
      return (
        <>
          <FoldedDoc fill="#6366F1" foldFill="#C7D2FE" x={6} y={5} w={22} h={29} />
          <path d="M11 16h12M11 21h9" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="28" cy="27" r="7.5" fill="#087BFA" />
          <path
            d="M28 21.8l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2Z"
            fill="#FDE047"
          />
        </>
      );

    case "word-to-pdf":
      return (
        <>
          <FoldedDoc fill="#2563EB" foldFill="#DBEAFE" x={7} y={5} w={23} h={28} />
          <text x="18" y="23.5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="900" fontFamily="sans-serif">
            W
          </text>
          <circle cx="29" cy="28" r="7" fill="#DC2626" />
          <path d="M26 28h6M29 25l3 3-3 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "pdf-to-word":
      return (
        <>
          <FoldedDoc fill="#DC2626" foldFill="#FECACA" x={7} y={5} w={23} h={28} />
          <text x="18" y="22.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900" fontFamily="sans-serif">
            PDF
          </text>
          <circle cx="29" cy="28" r="7" fill="#2563EB" />
          <text x="29" y="31" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">
            W
          </text>
        </>
      );

    case "excel-to-pdf":
      return (
        <>
          <FoldedDoc fill="#059669" foldFill="#D1FAE5" x={7} y={5} w={23} h={28} />
          <text x="18" y="23.5" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="900" fontFamily="sans-serif">
            X
          </text>
          <circle cx="29" cy="28" r="7" fill="#DC2626" />
          <path d="M26 28h6M29 25l3 3-3 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "pdf-to-excel":
      return (
        <>
          <FoldedDoc fill="#DC2626" foldFill="#FECACA" x={7} y={5} w={23} h={28} />
          <text x="18" y="22.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900" fontFamily="sans-serif">
            PDF
          </text>
          <circle cx="29" cy="28" r="7" fill="#059669" />
          <text x="29" y="31" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">
            X
          </text>
        </>
      );

    case "ppt-to-pdf":
      return (
        <>
          <rect x="6" y="7" width="26" height="22" rx="4" fill="#EA580C" />
          <rect x="10" y="11" width="18" height="3.5" rx="1.5" fill="#FFEDD5" />
          <rect x="10" y="17" width="12" height="3" rx="1.2" fill="#FED7AA" />
          <circle cx="29" cy="28" r="7" fill="#073BFA" />
          <path d="M26 28h6M29 25l3 3-3 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "file-opener":
      return (
        <>
          <path d="M5 12a3 3 0 0 1 3-3h8l3 3h13a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V12Z" fill="#087BFA" />
          <rect x="10" y="15" width="20" height="14" rx="2" fill="#fff" />
          <circle cx="20" cy="22" r="3.5" fill="#073BFA" />
          <circle cx="20" cy="22" r="1.4" fill="#fff" />
        </>
      );

    case "linkedin-rewind":
      return (
        <>
          <rect x="6" y="4" width="28" height="32" rx="5" fill="#06102B" stroke="#38BDF8" strokeWidth="1.8" />
          <circle cx="20" cy="14" r="5" fill="#087BFA" stroke="#fff" strokeWidth="1.5" />
          <text x="20" y="16" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="900" fontFamily="sans-serif">
            in
          </text>
          <rect x="10.5" y="22.5" width="8.5" height="5" rx="1.5" fill="#38BDF8" />
          <rect x="21" y="22.5" width="8.5" height="5" rx="1.5" fill="#087BFA" />
          <rect x="10.5" y="29" width="19" height="3.5" rx="1.5" fill="#F97316" />
        </>
      );

    case "passport-photo-sheet-maker":
      return (
        <>
          <rect x="6" y="4" width="28" height="32" rx="3" fill="#fff" stroke="#087BFA" strokeWidth="2.2" />
          <rect x="10" y="9" width="8.5" height="10" rx="1.5" fill="#073BFA" />
          <rect x="21.5" y="9" width="8.5" height="10" rx="1.5" fill="#087BFA" />
          <rect x="10" y="21.5" width="8.5" height="10" rx="1.5" fill="#38BDF8" />
          <rect x="21.5" y="21.5" width="8.5" height="10" rx="1.5" fill="#073BFA" />
        </>
      );

    case "emi-calculator":
      return (
        <>
          <rect x="7" y="4" width="26" height="32" rx="4" fill="#059669" />
          <rect x="11" y="8.5" width="18" height="6" rx="1.5" fill="#ECFDF5" />
          <text x="20" y="13.3" textAnchor="middle" fill="#065F46" fontSize="6" fontWeight="800" fontFamily="sans-serif">
            ₹ EMI
          </text>
          <circle cx="13.5" cy="20" r="2" fill="#fff" />
          <circle cx="20" cy="20" r="2" fill="#fff" />
          <circle cx="26.5" cy="20" r="2" fill="#fff" />
          <circle cx="13.5" cy="27" r="2" fill="#fff" />
          <circle cx="20" cy="27" r="2" fill="#fff" />
          <rect x="24.5" y="25" width="4" height="6" rx="1.5" fill="#FDE047" />
        </>
      );

    default:
      return (
        <>
          <FoldedDoc fill="#087BFA" foldFill="#BAE6FD" x={8} y={5} w={24} h={30} />
          <path d="M13 17h14M13 22h10M13 27h12" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
  }
}

export function ToolIcon({
  name,
  slug,
  className,
}: {
  name: string;
  slug?: string;
  className?: string;
}) {
  const key = slug ?? name.toLowerCase();
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {renderCustomToolLogo(key)}
    </svg>
  );
}
