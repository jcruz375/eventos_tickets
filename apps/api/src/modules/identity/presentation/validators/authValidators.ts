import { z } from 'zod';
import {
  MIN_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  USER_ROLE_VALUES,
} from '@/modules/identity/domain/constants.js';

const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 128;
const MAX_CPF_INPUT_LENGTH = 14;
const MAX_TOKEN_LENGTH = 4096;

const [firstRole, ...otherRoles] = USER_ROLE_VALUES;
const roleSchema = z.enum([firstRole ?? 'BUYER', ...otherRoles]);

export const registerInputSchema = z.object({
  name: z.string().trim().min(MIN_NAME_LENGTH).max(MAX_NAME_LENGTH),
  email: z.string().trim().email().max(MAX_EMAIL_LENGTH),
  cpf: z.string().trim().min(11).max(MAX_CPF_INPUT_LENGTH),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
  role: roleSchema.optional(),
});

export const loginInputSchema = z.object({
  email: z.string().trim().min(1).max(MAX_EMAIL_LENGTH),
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

export const tokenInputSchema = z
  .object({
    refreshToken: z.string().min(1).max(MAX_TOKEN_LENGTH).nullish(),
  })
  .nullish();
