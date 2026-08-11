export const theme = {
  color: {
    cream: "#FFF8E6",
    creamDeep: "#F9E6B8",
    butter: "#F6C96D",
    butterSoft: "#FBE7A3",
    blush: "#FFD8E7",
    blushDeep: "#F7AFC9",
    roseText: "#8B5064",
    cocoa: "#5B4636",
    cocoaSoft: "#8B735E",
    white: "#FFFEFA",
    line: "#F2DDC6",
    mint: "#B9E6D3",
    sky: "#B9D9FF",
    lilac: "#D8C6FF",
    danger: "#E88787",
    success: "#7DCBA4",
    warning: "#E9B75D",
    shadow: "rgba(139, 80, 100, 0.14)"
  },
  radius: {
    xs: 8,
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28
  },
  text: {
    tiny: 11,
    small: 12,
    body: 14,
    title: 18,
    display: 28
  }
} as const;

export const softShadow = {
  shadowColor: theme.color.shadow,
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 1,
  shadowRadius: 24,
  elevation: 4
};

export const moduleAccents = {
  dashboard: theme.color.butter,
  life: theme.color.blushDeep,
  pets: theme.color.mint,
  finance: theme.color.butterSoft,
  work: theme.color.sky,
  settings: theme.color.lilac
} as const;
