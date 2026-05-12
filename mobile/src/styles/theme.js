export const colors = {
  lightBackground: "#f5f5f5",
  darkBackground: "#000000",
  lightSurface: "#ffffff",
  darkSurface: "#1a1a1a",
  mutedSurface: "#2a2a2a",
  textPrimary: "#333333",
  textInverse: "#ffffff",
  textMuted: "#666666",
  textSubtle: "#888888",
  accent: "#632390",
  accentStrong: "#FFD700",
  success: "#00CC66",
  danger: "#FF4444",
  border: "#e0e0e0",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const typography = {
  title: 28,
  sectionTitle: 20,
  body: 16,
  caption: 14,
  small: 12,
};

export const shadows = {
  card: {
    shadowColor: colors.textPrimary,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  floating: {
    shadowColor: colors.textPrimary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
};

export function getRolePalette(role) {
  const darkRoles = new Set(["lecturer", "prl"]);

  if (darkRoles.has(role)) {
    return {
      background: colors.darkBackground,
      surface: colors.darkSurface,
      text: colors.textInverse,
      secondaryText: colors.textSubtle,
      border: colors.accent,
      accent: colors.accentStrong,
      button: colors.accent,
      buttonText: colors.textInverse,
    };
  }

  return {
    background: colors.lightBackground,
    surface: colors.lightSurface,
    text: colors.textPrimary,
    secondaryText: colors.textMuted,
    border: colors.border,
    accent: colors.accent,
    button: colors.accent,
    buttonText: colors.textInverse,
  };
}
