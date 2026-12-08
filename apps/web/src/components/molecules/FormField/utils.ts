export function getFieldHintId(fieldId: string): string {
  return `${fieldId}-hint`;
}

export function getFieldErrorId(fieldId: string): string {
  return `${fieldId}-error`;
}

export function getFieldDescribedBy(
  fieldId: string,
  hasHint: boolean,
  hasError: boolean,
): string | undefined {
  const ids: string[] = [];
  if (hasHint) {
    ids.push(getFieldHintId(fieldId));
  }
  if (hasError) {
    ids.push(getFieldErrorId(fieldId));
  }
  return ids.length > 0 ? ids.join(' ') : undefined;
}
