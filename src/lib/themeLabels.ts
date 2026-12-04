/** Display names for themes and kinds, and the grouped list used by theme pickers. */
import { ALL_MOBS, COSTUME_GROUPS, MOB_GROUPS, POP_LABELS, mobLabel, type Theme } from './randomSkin';

const LABELS: Record<string, string> = {
  human: 'Human', mob: 'Any mob', scifi: 'Any sci-fi', fantasy: 'Any fantasy', any: 'Surprise me',
  astronaut: 'Astronaut', cyborg: 'Cyborg', robot: 'Robot', alien: 'Alien',
  knight: 'Knight', wizard: 'Wizard', ninja: 'Ninja',
  ...POP_LABELS,
  heroes: 'Any hero', spooky: 'Any spooky', adventure: 'Any adventurer', jobs: 'Any job', stars: 'Any star',
  holidays: 'Any holiday', sports: 'Any sport', food: 'Any food', onesies: 'Any onesie', history: 'Any historical',
  storybook: 'Any storybook', circus: 'Any circus', funny: 'Any funny', camo: 'Any camo', galaxy: 'Any space saga', quest: 'Any adventurer', neon: 'Any cyberpunk', mythic: 'Any mythic', outdoors: 'Any outdoors',
  ...Object.fromEntries(MOB_GROUPS.map((g) => [`mob:${g.id}`, g.label])),
};

export const themeLabel = (t: Theme) => LABELS[t] ?? mobLabel(t) ?? t;

/** Every theme, grouped for a <select>. */
export const THEME_OPTION_GROUPS: { label: string; options: Theme[] }[] = [
  { label: 'General', options: ['any', 'human', 'mob', ...COSTUME_GROUPS.map((g) => g.id)] },
  { label: 'Mob groups', options: MOB_GROUPS.map((g) => `mob:${g.id}`) },
  ...COSTUME_GROUPS.map((g) => ({ label: g.label, options: g.kinds as Theme[] })),
  ...MOB_GROUPS.map((g) => ({ label: `${g.label} mobs`, options: ALL_MOBS.filter((m) => m.group === g.id).map((m) => m.id) })),
];

/** Group themes read better with "mob" after them in option lists ("Nether mobs"). */
export const themeOptionLabel = (t: Theme) => (t.startsWith('mob:') ? `${themeLabel(t)} (any)` : themeLabel(t));
