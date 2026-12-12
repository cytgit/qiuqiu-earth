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

export const interactionIconSchema = z.enum([
  'water',
  'bamboo',
  'ice',
  'magma',
  'rain',
  'fish',
  'brush',
  'stone',
  'microbe',
  'moon',
  'sun',
  'earth',
  'rotate',
]);

const directManipulationSchema = z.object({
  type: z.literal('drag-to-target'),
  prompt: z.string().trim().min(1),
  successText: z.string().trim().min(1),
  retryText: z.string().trim().min(1),
  object: z.object({
    label: z.string().trim().min(1),
    icon: interactionIconSchema,
  }),
  target: z.object({
    label: z.string().trim().min(1),
  }),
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
  interaction: directManipulationSchema,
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
