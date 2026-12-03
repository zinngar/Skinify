/** Display names for themes and kinds, and the grouped list used by theme pickers. */
import { ALL_MOBS, FANTASY_KINDS, MOB_GROUPS, SCIFI_KINDS, mobLabel, type Theme } from './randomSkin';

const LABELS: Record<string, string> = {
  human: 'Human', mob: 'Any mob', scifi: 'Any sci-fi', fantasy: 'Any fantasy', any: 'Surprise me',
  astronaut: 'Astronaut', cyborg: 'Cyborg', robot: 'Robot', alien: 'Alien',
  knight: 'Knight', wizard: 'Wizard', ninja: 'Ninja',
  ...Object.fromEntries(MOB_GROUPS.map((g) => [`mob:${g.id}`, g.label])),
};

export const themeLabel = (t: Theme) => LABELS[t] ?? mobLabel(t) ?? t;

/** Every theme, grouped for a <select>. */
export const THEME_OPTION_GROUPS: { label: string; options: Theme[] }[] = [
  { label: 'General', options: ['any', 'human', 'mob', 'scifi', 'fantasy'] },
  { label: 'Mob groups', options: MOB_GROUPS.map((g) => `mob:${g.id}`) },
  { label: 'Sci-fi', options: SCIFI_KINDS },
  { label: 'Fantasy', options: FANTASY_KINDS },
  ...MOB_GROUPS.map((g) => ({ label: `${g.label} mobs`, options: ALL_MOBS.filter((m) => m.group === g.id).map((m) => m.id) })),
];

/** Group themes read better with "mob" after them in option lists ("Nether mobs"). */
export const themeOptionLabel = (t: Theme) => (t.startsWith('mob:') ? `${themeLabel(t)} (any)` : themeLabel(t));
