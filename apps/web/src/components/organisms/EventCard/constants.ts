import { EventStatus } from '@eventos/graphql';
import type { TBaseBadgeVariant } from '@/components/atoms/BaseBadge';

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  [EventStatus.Draft]: 'Rascunho',
  [EventStatus.Published]: 'Publicado',
  [EventStatus.SalesOpen]: 'Vendas Abertas',
  [EventStatus.SoldOut]: 'Esgotado',
  [EventStatus.Cancelled]: 'Cancelado',
  [EventStatus.Finished]: 'Encerrado',
};

export const EVENT_STATUS_VARIANTS: Record<EventStatus, TBaseBadgeVariant> = {
  [EventStatus.Draft]: 'neutral',
  [EventStatus.Published]: 'primary',
  [EventStatus.SalesOpen]: 'success',
  [EventStatus.SoldOut]: 'danger',
  [EventStatus.Cancelled]: 'danger',
  [EventStatus.Finished]: 'neutral',
};
