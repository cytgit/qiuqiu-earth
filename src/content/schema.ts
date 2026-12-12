import { z } from 'zod';

export const themeOrder = ['life', 'earth-science', 'natural-history', 'astronomy'] as const;
export type Theme = (typeof themeOrder)[number];

export const themeLabels: Record<Theme, string> = {
  life: '生物',
  'earth-science': '自然与科学',
  'natural-history': '自然历史',
  astronomy: '天空',
};

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const interactionOptionSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  correct: z.boolean(),
});

const interactionSchema = z
  .object({
    type: z.enum(['tap-choice', 'drag-match']),
    prompt: z.string().trim().min(1),
    successText: z.string().trim().min(1),
    retryText: z.string().trim().min(1),
    options: z.array(interactionOptionSchema).min(2).max(4),
  })
  .superRefine((interaction, ctx) => {
    const correctCount = interaction.options.filter((option) => option.correct).length;
    if (correctCount !== 1) {
      ctx.addIssue({
        code: 'custom',
        message: '每个互动必须恰好有一个正确答案',
        path: ['options'],
      });
    }
    if (new Set(interaction.options.map((option) => option.id)).size !== interaction.options.length) {
      ctx.addIssue({
        code: 'custom',
        message: '互动选项 id 不能重复',
        path: ['options'],
      });
    }
  });

export const knowledgeSpotSchema = z.object({
  id: z.string().trim().min(1),
  theme: z.enum(themeOrder),
  title: z.string().trim().min(1),
  shortTitle: z.string().trim().min(1),
  location: locationSchema.nullable(),
  illustration: z.object({
    src: z.string().trim().min(1),
    alt: z.string().trim().min(1),
  }),
  narration: z.object({
    src: z.string().trim().min(1),
    transcript: z.string().trim().min(1),
    durationSeconds: z.number().positive(),
  }),
  question: z.string().trim().min(1),
  facts: z.array(z.string().trim().min(1)).min(2).max(3),
  interaction: interactionSchema,
  stamp: z.object({
    icon: z.string().trim().min(1),
    label: z.string().trim().min(1),
  }),
  sources: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        url: z.string().url(),
      }),
    )
    .min(1),
  reviewStatus: z.literal('approved'),
});

export type KnowledgeSpot = z.infer<typeof knowledgeSpotSchema>;
export type Interaction = KnowledgeSpot['interaction'];
