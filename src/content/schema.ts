import { z } from 'zod';

export const sectionOrder = ['earth', 'sky'] as const;
export type Section = (typeof sectionOrder)[number];

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const interactionIconSchema = z.enum([
  'water',
  'bamboo',
  'ice',
  'egg',
  'leaf',
  'fruit',
  'fish',
  'krill',
  'plankton',
  'seagrass',
  'rock',
  'anemone',
  'grass',
  'cub',
  'joey',
  'rotate',
  'moon',
  'sun',
]);

const directManipulationSchema = z.object({
  type: z.literal('drag-to-target'),
  prompt: z.string().trim().min(1),
  successText: z.string().trim().min(1),
  retryText: z.string().trim().min(1),
  object: z.object({
    label: z.string().trim().min(1),
    icon: interactionIconSchema,
    shape: z.string().trim().min(1),
    imageSrc: z.string().trim().min(1).optional(),
  }),
  target: z.object({
    label: z.string().trim().min(1),
    shape: z.string().trim().min(1),
    x: z.number().min(0).max(100).optional(),
    y: z.number().min(0).max(100).optional(),
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
  }),
});

const sceneSchema = z.object({
  kind: z.enum(['photo-diorama', 'celestial', 'earth-experiment']),
  background: z
    .object({
      src: z.string().trim().min(1),
      alt: z.string().trim().min(1),
    })
    .optional(),
  successBackground: z
    .object({
      src: z.string().trim().min(1),
      alt: z.string().trim().min(1),
    })
    .optional(),
  thumbnail: z.string().trim().min(1).optional(),
});

export const knowledgeSpotSchema = z.object({
  id: z.string().trim().min(1),
  section: z.enum(sectionOrder),
  title: z.string().trim().min(1),
  shortTitle: z.string().trim().min(1),
  location: locationSchema.nullable(),
  narration: z.object({
    src: z.string().trim().min(1),
    transcript: z.string().trim().min(1),
    durationSeconds: z.number().positive(),
  }),
  question: z.string().trim().min(1),
  facts: z.array(z.string().trim().min(1)).min(2).max(3),
  scene: sceneSchema,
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
