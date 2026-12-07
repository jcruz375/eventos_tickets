export type TBemModifiers = Record<string, boolean | undefined>;

export interface IBemHelper {
  block: (modifiers?: TBemModifiers) => string;
  element: (elementName: string, modifiers?: TBemModifiers) => string;
}

function resolveClassName(
  styles: Record<string, string>,
  key: string,
): string {
  return styles[key] ?? key;
}

export function createBem(
  styles: Record<string, string>,
  blockName: string,
): IBemHelper {
  const buildClasses = (
    baseKey: string,
    modifiers?: TBemModifiers,
  ): string => {
    const classes: string[] = [resolveClassName(styles, baseKey)];

    if (modifiers) {
      for (const [modifier, isActive] of Object.entries(modifiers)) {
        if (isActive) {
          classes.push(resolveClassName(styles, `${baseKey}--${modifier}`));
        }
      }
    }

    return classes.join(' ');
  };

  return {
    block: (modifiers?: TBemModifiers): string =>
      buildClasses(blockName, modifiers),
    element: (elementName: string, modifiers?: TBemModifiers): string =>
      buildClasses(`${blockName}__${elementName}`, modifiers),
  };
}
