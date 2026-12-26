import { createStrokeIcon } from "@/components/icons/icon";

export const SearchIcon = createStrokeIcon(
  <>
    <circle cx={7} cy={7} r={5} />
    <path d="M11 11l3.5 3.5" />
  </>,
);

export const ChevronDownIcon = createStrokeIcon(<path d="M4 6l4 4 4-4" />);

export const ChevronRightIcon = createStrokeIcon(
  <path d="M6 3.5L10 8l-4 4.5" />,
);

export const CheckIcon = createStrokeIcon(<path d="M3.5 8.2l3 3L12.5 5" />);

export const MinusIcon = createStrokeIcon(<path d="M3.5 8h9" />);

export const SortIcon = createStrokeIcon(
  <path d="M8 3v10M8 13l-3-3M8 13l3-3" />,
);

export const FilterIcon = createStrokeIcon(
  <path d="M2.5 4h11M4.5 8h7M6.5 12h3" />,
);

export const ListViewIcon = createStrokeIcon(
  <path d="M2 4h12M2 8h12M2 12h12" />,
);

export const GridViewIcon = createStrokeIcon(
  <>
    <rect x={2} y={2} width={5} height={5} />
    <rect x={9} y={2} width={5} height={5} />
    <rect x={2} y={9} width={5} height={5} />
    <rect x={9} y={9} width={5} height={5} />
  </>,
);

export const MoreHorizontalIcon = createStrokeIcon(
  <>
    <circle cx={4} cy={8} r={0.6} fill="currentColor" stroke="none" />
    <circle cx={8} cy={8} r={0.6} fill="currentColor" stroke="none" />
    <circle cx={12} cy={8} r={0.6} fill="currentColor" stroke="none" />
  </>,
);

export const ErrorIcon = createStrokeIcon(
  <>
    <circle cx={8} cy={8} r={6} />
    <path d="M8 5.5v3.5M8 11.2v.2" />
  </>,
);

export const ClockIcon = createStrokeIcon(
  <>
    <circle cx={8} cy={8} r={5.5} />
    <path d="M8 5.2v3l2 1.2" />
  </>,
);

export const LinkIcon = createStrokeIcon(
  <>
    <path d="M6.5 9.5l3-3" />
    <path d="M7.5 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1" />
    <path d="M8.5 11.5l-1 1A2.5 2.5 0 014 9l1-1" />
  </>,
);

export const ChevronLeftIcon = createStrokeIcon(<path d="M10 3.5L6 8l4 4.5" />);

export const CopyIcon = createStrokeIcon(
  <>
    <rect x={5.5} y={5.5} width={8} height={8} rx={1} />
    <path d="M10.5 5.5v-2a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2" />
  </>,
);

export const RefreshIcon = createStrokeIcon(
  <>
    <path d="M13 8a5 5 0 11-1.5-3.6" />
    <path d="M13 2.5v3h-3" />
  </>,
);

export const BranchIcon = createStrokeIcon(
  <>
    <path d="M4.5 2.5v11" />
    <circle cx={11.5} cy={4} r={1.5} />
    <path d="M11.5 5.5c0 3-7 2.5-7 6" />
  </>,
);

export const CalendarIcon = createStrokeIcon(
  <path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3" />,
);

export const UserIcon = createStrokeIcon(
  <>
    <circle cx={8} cy={5.25} r={2.75} />
    <path d="M2.5 14c.5-2.5 2.8-4 5.5-4s5 1.5 5.5 4" />
  </>,
);

export const WarningIcon = createStrokeIcon(
  <>
    <path d="M7.13 2.5a1 1 0 011.74 0l5.5 9.5a1 1 0 01-.87 1.5h-11a1 1 0 01-.87-1.5z" />
    <path d="M8 6.25v3M8 11.25v.01" />
  </>,
);

export const InfoIcon = createStrokeIcon(
  <>
    <circle cx={8} cy={8} r={6} />
    <path d="M8 7.5v3.5M8 5v.01" />
  </>,
);

export const DownloadIcon = createStrokeIcon(
  <path d="M8 2.5v7.5M8 10l-3-3M8 10l3-3M3 13.5h10" />,
);
