import { z } from 'zod';

export const skillSchema = z.object({
  title: z.string().min(1, 'Skill title is required'),
  category: z.string().min(1, 'Category is required')
});

export const fcmTokenSchema = z.object({
  fcmToken: z.string().min(1, 'FCM token is required')
});

export const userProfileSchema = z.object({
  firebaseUid: z.string().min(1, 'Firebase UID is required'),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Valid email is required'),
  neighborhood: z.string().min(1, 'Neighborhood is required'),
  bio: z.string().default(''),
  skillsOffered: z.array(skillSchema).default([]),
  skillsWanted: z.array(skillSchema).default([]),
  fcmToken: z.string().nullable().optional()
});

export const userUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  neighborhood: z.string().min(1, 'Neighborhood is required'),
  bio: z.string().optional(),
  skillsOffered: z.array(skillSchema),
  skillsWanted: z.array(skillSchema)
});

export const tradeProposalSchema = z.object({
  targetUserId: z.string().min(1, 'Target user ID is required'),
  offeredByMe: z.string().min(1, 'Offered skill is required'),
  requestedFromTarget: z.string().min(1, 'Requested skill is required'),
  scheduledAt: z.string().optional(),
  recurring: z.boolean().default(false)
});

export const tradeStatusSchema = z.object({
  status: z.enum(['proposed', 'accepted', 'completed', 'cancelled'])
});

export const sessionStatusSchema = z.object({
  status: z.enum(['scheduled', 'completed', 'no_show_a', 'no_show_b', 'cancelled'])
});

export const reviewSchema = z.object({
  tradeId: z.string().min(1, 'Trade ID is required'),
  revieweeId: z.string().min(1, 'Reviewee ID is required'),
  rating: z.number().min(1).max(5, 'Rating must be between 1 and 5'),
  comment: z.string().default('')
});

export const resolveDisputeSchema = z.object({
  resolution: z.enum(['upheld', 'overturned'])
});
