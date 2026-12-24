import { z } from 'zod';

const cleanText = (val: string) => val.replace(/\s+/g, ' ').trim();

export const createApplicationSchema = z
  .object({
    fullName: z
      .string({ message: 'Informe o nome completo.' })
      .transform(cleanText)
      .pipe(
        z
          .string()
          .min(3, 'O nome completo deve ter pelo menos 3 caracteres.')
          .max(120, 'O nome completo não pode exceder 120 caracteres.'),
      ),
    username: z
      .string({ message: 'Informe o username.' })
      .transform((val) => val.trim().replace(/^@+/, ''))
      .pipe(
        z
          .string()
          .min(2, 'O username deve ter pelo menos 2 caracteres.')
          .max(50, 'O username não pode exceder 50 caracteres.')
          .regex(
            /^[A-Za-z0-9._-]+$/,
            'O username pode conter apenas letras, números, ponto (.), hífen (-) ou underscore (_).',
          ),
      ),
    age: z.coerce
      .number({ message: 'Informe uma idade válida.' })
      .int('A idade deve ser um número inteiro.')
      .min(13, 'A idade mínima para candidatura é 13 anos.')
      .max(120, 'Informe uma idade válida.'),
    city: z
      .string({ message: 'Informe a cidade.' })
      .transform(cleanText)
      .pipe(
        z
          .string()
          .min(2, 'A cidade deve ter pelo menos 2 caracteres.')
          .max(100, 'A cidade não pode exceder 100 caracteres.'),
      ),
    previousClan: z.boolean({ message: 'Indique se já pertenceu a outro clã.' }),
    previousClanName: z
      .string()
      .optional()
      .default('')
      .transform(cleanText)
      .pipe(z.string().max(120, 'O nome do clã anterior é muito longo.')),
    reason: z
      .string({ message: 'Explique por que deseja entrar no Vanderbilt Clã.' })
      .transform((val) => val.trim())
      .pipe(
        z
          .string()
          .min(15, 'Descreva a sua motivação com pelo menos 15 caracteres.')
          .max(1200, 'A resposta não pode exceder 1200 caracteres.'),
      ),
    recommendedBy: z
      .string()
      .optional()
      .default('')
      .transform(cleanText)
      .pipe(z.string().max(120, 'O campo de recomendação é muito longo.')),
    knowsMember: z.boolean({ message: 'Indique se conhece algum membro atual.' }),
    knowsMemberDetails: z
      .string()
      .optional()
      .default('')
      .transform(cleanText)
      .pipe(z.string().max(200, 'O nome dos membros conhecidos é muito longo.')),
    acceptedCodeRead: z.literal(true, {
      message: 'É obrigatório confirmar que leu e compreendeu o código de conduta.',
    }),
    acceptedTerms: z.literal(true, {
      message: 'É obrigatório aceitar os termos, princípios e hierarquia do clã.',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.previousClan && data.previousClanName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['previousClanName'],
        message: 'Informe o nome do clã anterior.',
      });
    }
    if (data.knowsMember && data.knowsMemberDetails.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['knowsMemberDetails'],
        message: 'Informe qual membro atual conhece.',
      });
    }
  });

export const loginSchema = z.object({
  username: z
    .string()
    .transform((val) => val.trim())
    .pipe(z.string().min(2, 'Informe o utilizador.').max(60)),
  password: z
    .string()
    .min(1, 'Informe a palavra-passe.')
    .max(200),
});

export const setupAdminSchema = z.object({
  username: z
    .string()
    .transform((val) => val.trim())
    .pipe(
      z
        .string()
        .min(3, 'O utilizador deve ter pelo menos 3 caracteres.')
        .max(40, 'O utilizador não pode exceder 40 caracteres.')
        .regex(/^[A-Za-z0-9._-]+$/, 'Use apenas letras, números, ponto, hífen ou underscore.'),
    ),
  displayName: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(2, 'Informe o nome de exibição.').max(80)),
  password: z
    .string()
    .min(8, 'A palavra-passe deve ter pelo menos 8 caracteres.')
    .max(200, 'A palavra-passe é muito longa.'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a palavra-passe atual.').max(200),
  newPassword: z
    .string()
    .min(8, 'A nova palavra-passe deve ter pelo menos 8 caracteres.')
    .max(200),
});

export const updateApplicationSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  adminNotes: z
    .string()
    .transform((val) => val.trim())
    .pipe(z.string().max(1500, 'As observações não podem exceder 1500 caracteres.'))
    .optional(),
});

export const protocolParamSchema = z
  .string()
  .transform((val) => val.trim().toUpperCase())
  .pipe(z.string().regex(/^VBC-\d{4}-[A-Z0-9]{6}$/, 'Formato de protocolo inválido.'));
