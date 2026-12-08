import {
  GraphQLError,
  Kind,
  NoSchemaIntrospectionCustomRule,
  type FieldNode,
  type FragmentDefinitionNode,
  type SelectionSetNode,
  type ValidationContext,
  type ValidationRule,
} from 'graphql';
import type { Plugin } from 'graphql-yoga';

const LIST_FIELD_NAMES = new Set(['events', 'myEvents', 'sectors', 'batches', 'seats']);
const DEFAULT_LIST_MULTIPLIER = 10;

function collectFragments(context: ValidationContext): Map<string, FragmentDefinitionNode> {
  const fragments = new Map<string, FragmentDefinitionNode>();
  for (const definition of context.getDocument().definitions) {
    if (definition.kind === Kind.FRAGMENT_DEFINITION) {
      fragments.set(definition.name.value, definition);
    }
  }
  return fragments;
}

function computeSelectionDepth(
  selectionSet: SelectionSetNode | undefined,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
): number {
  if (!selectionSet) {
    return 0;
  }

  let maxChildDepth = 0;
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (selection.name.value === '__typename') {
        continue;
      }
      const childDepth = computeSelectionDepth(selection.selectionSet, fragments, visitedFragments);
      const fieldDepth = 1 + childDepth;
      if (fieldDepth > maxChildDepth) {
        maxChildDepth = fieldDepth;
      }
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      const childDepth = computeSelectionDepth(selection.selectionSet, fragments, visitedFragments);
      if (childDepth > maxChildDepth) {
        maxChildDepth = childDepth;
      }
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragmentName = selection.name.value;
      if (visitedFragments.has(fragmentName)) {
        continue;
      }
      const fragment = fragments.get(fragmentName);
      if (!fragment) {
        continue;
      }
      visitedFragments.add(fragmentName);
      const childDepth = computeSelectionDepth(fragment.selectionSet, fragments, visitedFragments);
      visitedFragments.delete(fragmentName);
      if (childDepth > maxChildDepth) {
        maxChildDepth = childDepth;
      }
    }
  }

  return maxChildDepth;
}

export function createMaxDepthPlugin(maxDepth = 7): Plugin {
  const rule: ValidationRule = (context) => {
    const fragments = collectFragments(context);
    return {
      OperationDefinition(node): void {
        const depth = computeSelectionDepth(node.selectionSet, fragments, new Set());
        if (depth > maxDepth) {
          context.reportError(
            new GraphQLError(
              `Profundidade da query (${depth}) excede o limite máximo permitido (${maxDepth}).`,
              {
                nodes: [node],
                extensions: { code: 'QUERY_DEPTH_LIMIT_EXCEEDED', maxDepth, depth },
              },
            ),
          );
        }
      },
    };
  };

  return {
    onValidate({ addValidationRule }): void {
      addValidationRule(rule);
    },
  };
}

function countAliases(
  selectionSet: SelectionSetNode | undefined,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
): number {
  if (!selectionSet) {
    return 0;
  }

  let total = 0;
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (selection.alias) {
        total += 1;
      }
      total += countAliases(selection.selectionSet, fragments, visitedFragments);
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      total += countAliases(selection.selectionSet, fragments, visitedFragments);
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragmentName = selection.name.value;
      if (visitedFragments.has(fragmentName)) {
        continue;
      }
      const fragment = fragments.get(fragmentName);
      if (!fragment) {
        continue;
      }
      visitedFragments.add(fragmentName);
      total += countAliases(fragment.selectionSet, fragments, visitedFragments);
      visitedFragments.delete(fragmentName);
    }
  }
  return total;
}

export function createMaxAliasesPlugin(maxAliases = 15): Plugin {
  const rule: ValidationRule = (context) => {
    const fragments = collectFragments(context);
    return {
      OperationDefinition(node): void {
        const aliases = countAliases(node.selectionSet, fragments, new Set());
        if (aliases > maxAliases) {
          context.reportError(
            new GraphQLError(
              `Quantidade de aliases (${aliases}) excede o limite máximo permitido (${maxAliases}).`,
              {
                nodes: [node],
                extensions: { code: 'QUERY_ALIASES_LIMIT_EXCEEDED', maxAliases, aliases },
              },
            ),
          );
        }
      },
    };
  };

  return {
    onValidate({ addValidationRule }): void {
      addValidationRule(rule);
    },
  };
}

function getListMultiplier(field: FieldNode): number {
  if (!LIST_FIELD_NAMES.has(field.name.value)) {
    return 1;
  }
  const limitArg = field.arguments?.find((arg) => arg.name.value === 'limit');
  if (limitArg && limitArg.value.kind === Kind.INT) {
    const parsed = Number.parseInt(limitArg.value.value, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(parsed, 50);
    }
  }
  return DEFAULT_LIST_MULTIPLIER;
}

function computeComplexity(
  selectionSet: SelectionSetNode | undefined,
  fragments: Map<string, FragmentDefinitionNode>,
  visitedFragments: Set<string>,
): number {
  if (!selectionSet) {
    return 0;
  }

  let total = 0;
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (selection.name.value === '__typename') {
        continue;
      }
      const childrenCost = computeComplexity(selection.selectionSet, fragments, visitedFragments);
      const baseCost = selection.selectionSet ? 2 : 1;
      const multiplier = getListMultiplier(selection);
      total += baseCost + childrenCost * multiplier;
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      total += computeComplexity(selection.selectionSet, fragments, visitedFragments);
    } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragmentName = selection.name.value;
      if (visitedFragments.has(fragmentName)) {
        continue;
      }
      const fragment = fragments.get(fragmentName);
      if (!fragment) {
        continue;
      }
      visitedFragments.add(fragmentName);
      total += computeComplexity(fragment.selectionSet, fragments, visitedFragments);
      visitedFragments.delete(fragmentName);
    }
  }

  return total;
}

export function createQueryComplexityPlugin(maxComplexity = 15000): Plugin {
  const rule: ValidationRule = (context) => {
    const fragments = collectFragments(context);
    return {
      OperationDefinition(node): void {
        const complexity = computeComplexity(node.selectionSet, fragments, new Set());
        if (complexity > maxComplexity) {
          context.reportError(
            new GraphQLError(
              `Complexidade da query (${complexity}) excede o limite máximo permitido (${maxComplexity}).`,
              {
                nodes: [node],
                extensions: {
                  code: 'QUERY_COMPLEXITY_LIMIT_EXCEEDED',
                  maxComplexity,
                  complexity,
                },
              },
            ),
          );
        }
      },
    };
  };

  return {
    onValidate({ addValidationRule }): void {
      addValidationRule(rule);
    },
  };
}

export function createDisableIntrospectionPlugin(isDisabled: boolean): Plugin {
  return {
    onValidate({ addValidationRule }): void {
      if (isDisabled) {
        addValidationRule(NoSchemaIntrospectionCustomRule);
      }
    },
  };
}
