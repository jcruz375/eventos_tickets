import type { IStaffConflictAlert } from '@/stores/staffCheckin/types';

export interface IConflictAlertsPanelProps {
  conflicts: readonly IStaffConflictAlert[];
}
