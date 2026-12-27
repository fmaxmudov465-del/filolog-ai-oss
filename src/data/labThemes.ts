import type { LabId } from "../types/filolog";

export interface LabTheme {
  topBar: string;
  indicator: string;
  textAccent: string;
  kicker: string;
  iconBox: string;
  divider: string;
  cardBorderHover: string;
  cardSurfaceHover: string;
  activeTab: string;
  focusBorder: string;
  button: string;
  buttonOutline: string;
}

export const LAB_THEMES: Record<LabId, LabTheme> = {
  linguist: {
    topBar: "bg-emerald",
    indicator: "bg-emerald",
    textAccent: "text-emerald",
    kicker: "text-emerald",
    iconBox: "bg-emerald/10 text-emerald border border-emerald/25",
    divider: "bg-emerald/45",
    cardBorderHover: "hover:border-emerald/60",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-emerald text-ivory border-emerald",
    focusBorder: "focus:border-emerald focus:ring-1 focus:ring-emerald/30",
    button: "bg-emerald text-ivory hover:bg-emerald-deep",
    buttonOutline:
      "border-emerald/40 text-emerald hover:bg-emerald hover:text-ivory",
  },
  literary: {
    topBar: "bg-burgundy",
    indicator: "bg-burgundy",
    textAccent: "text-burgundy",
    kicker: "text-burgundy",
    iconBox: "bg-burgundy/10 text-burgundy border border-burgundy/25",
    divider: "bg-burgundy/45",
    cardBorderHover: "hover:border-burgundy/60",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-burgundy text-ivory border-burgundy",
    focusBorder: "focus:border-burgundy focus:ring-1 focus:ring-burgundy/30",
    button: "bg-burgundy text-ivory hover:bg-burgundy-deep",
    buttonOutline:
      "border-burgundy/40 text-burgundy hover:bg-burgundy hover:text-ivory",
  },
  lexicographer: {
    topBar: "bg-gold",
    indicator: "bg-gold-deep",
    textAccent: "text-gold-text",
    kicker: "text-gold-text",
    iconBox: "bg-gold/15 text-gold-text border border-gold/35",
    divider: "bg-gold/55",
    cardBorderHover: "hover:border-gold-deep/65",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-gold-deep text-ivory border-gold-deep",
    focusBorder: "focus:border-gold-deep focus:ring-1 focus:ring-gold/35",
    button: "bg-gold-deep text-ivory hover:bg-gold-text",
    buttonOutline:
      "border-gold-deep/45 text-gold-text hover:bg-gold-deep hover:text-ivory",
  },
  poetry: {
    topBar: "bg-muted-purple",
    indicator: "bg-muted-purple",
    textAccent: "text-muted-purple-deep",
    kicker: "text-muted-purple-deep",
    iconBox: "bg-muted-purple/12 text-muted-purple-deep border border-muted-purple/30",
    divider: "bg-muted-purple/45",
    cardBorderHover: "hover:border-muted-purple/60",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-muted-purple-deep text-ivory border-muted-purple-deep",
    focusBorder:
      "focus:border-muted-purple focus:ring-1 focus:ring-muted-purple/30",
    button: "bg-muted-purple-deep text-ivory hover:bg-muted-purple",
    buttonOutline:
      "border-muted-purple/45 text-muted-purple-deep hover:bg-muted-purple-deep hover:text-ivory",
  },
  editor: {
    topBar: "bg-academic-blue",
    indicator: "bg-academic-blue",
    textAccent: "text-academic-blue",
    kicker: "text-academic-blue",
    iconBox: "bg-academic-blue/10 text-academic-blue border border-academic-blue/25",
    divider: "bg-academic-blue/45",
    cardBorderHover: "hover:border-academic-blue/60",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-academic-blue text-ivory border-academic-blue",
    focusBorder:
      "focus:border-academic-blue focus:ring-1 focus:ring-academic-blue/30",
    button: "bg-academic-blue text-ivory hover:bg-academic-blue-deep",
    buttonOutline:
      "border-academic-blue/40 text-academic-blue hover:bg-academic-blue hover:text-ivory",
  },
  postmaker: {
    topBar: "bg-forest",
    indicator: "bg-forest",
    textAccent: "text-forest",
    kicker: "text-forest",
    iconBox: "bg-forest/10 text-forest border border-forest/25",
    divider: "bg-forest/45",
    cardBorderHover: "hover:border-forest/60",
    cardSurfaceHover: "hover:bg-ivory",
    activeTab: "bg-forest text-ivory border-forest",
    focusBorder: "focus:border-forest focus:ring-1 focus:ring-forest/30",
    button: "bg-forest text-ivory hover:bg-forest-soft",
    buttonOutline:
      "border-forest/40 text-forest hover:bg-forest hover:text-ivory",
  },
};
