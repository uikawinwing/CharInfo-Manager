// Keep the live numerals in the plain upper field. Each hem starts at (104,112)
// and ends at (8,112) in the shared 112 × 148 fabric template.
export const flagStyles = {
  swallow: {
    name: '燕尾',
    hem: 'V142L56 111 8 142V112',
    device:
      'M17 101Q36 100 49 110L34 107 17 124 24 108ZM95 101Q76 100 63 110L78 107 95 124 88 108ZM56 96 62 103 56 109 50 103Z',
  },
  arch: {
    name: '月弧',
    hem: 'C99 153 13 153 8 112',
    device: 'M25 98Q56 137 87 98Q56 154 25 98ZM56 98 59 107 68 110 59 112 56 120 53 112 44 110 53 107Z',
  },
  blade: {
    name: '剑锋',
    hem: 'L56 145 8 112',
    device: 'M19 102 48 109 39 112ZM93 102 64 109 73 112ZM56 94 60 106 71 109 60 112 56 133 52 112 41 109 52 106Z',
  },
  keep: {
    name: '城垛',
    hem: 'V137H84V124H67V143H45V124H28V137H8V112',
    device: 'M14 103H37V109H45V103H67V109H75V103H98V111H82V116H60V124L56 130 52 124V116H30V111H14Z',
  },
  lily: {
    name: '百合',
    hem: 'Q100 131 78 126Q67 127 56 145Q45 127 34 126Q12 131 8 112',
    device: 'M56 131Q42 109 56 95Q70 109 56 131ZM50 121Q21 123 23 105Q39 99 50 121ZM62 121Q91 123 89 105Q73 99 62 121Z',
  },
} as const;
export type FlagStyle = keyof typeof flagStyles;
export function normalizeFlagStyle(value: unknown): FlagStyle | undefined {
  return typeof value === 'string' && Object.hasOwn(flagStyles, value) ? (value as FlagStyle) : undefined;
}
