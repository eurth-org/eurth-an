// Font Awesome Free (solid) icons used on the site.
// Import each icon by name so the Worker bundle only carries the icons we use.
// To add an icon: import it here and add it to `icons` under a short kebab-case name.
// Licence: Font Awesome Free, icons CC BY 4.0 (https://fontawesome.com/license/free).
import {
  faArrowRight,
  faCaretDown,
  faChartLine,
  faFlag,
  faGlobe,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';

export const icons = {
  'arrow-right': faArrowRight,
  'caret-down': faCaretDown,
  'chart-line': faChartLine,
  flag: faFlag,
  globe: faGlobe,
} satisfies Record<string, IconDefinition>;

export type IconName = keyof typeof icons;
