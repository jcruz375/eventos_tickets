export const USER_ROLES = {
  BUYER: 'BUYER',
  ORGANIZER: 'ORGANIZER',
  STAFF: 'STAFF',
} as const;

export type TUserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const USER_ROLE_VALUES: readonly TUserRole[] = Object.values(USER_ROLES);

export const MIN_PASSWORD_LENGTH = 8;
export const MIN_NAME_LENGTH = 2;
export const CPF_LENGTH = 11;
