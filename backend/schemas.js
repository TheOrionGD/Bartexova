import { z } from 'zod';

export const skillSchema = z.object({
  title: z.string().min(1, 'Skill title is required'),
  category: z.string().min(1, 'Category is required'),
  portfolioUrl: z.string().nullable().optional(),
  demoClipUrl: z.string().nullable().optional()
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
  fcmToken: z.string().nullable().optional(),
  
  // Real-time location coordinates
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  isAndroidDevice: z.boolean().nullable().optional(),

  // Profile integrity fields
  trustAgreement: z.boolean().nullable().optional(),
  addressMatchAgreement: z.boolean().nullable().optional(),
  skillAuthenticityAgreement: z.boolean().nullable().optional(),
  barterPreference: z.string().nullable().optional(),
  neighborhoodStatus: z.string().nullable().optional(),
  verificationType: z.string().nullable().optional(),
  badge: z.string().nullable().optional(),

  // Phone, Email OTP, LinkedIn & Profile fields
  phoneNumber: z.string().nullable().optional(),
  phoneVerified: z.boolean().default(false),
  emailVerified: z.boolean().default(false),
  linkedInId: z.string().nullable().optional(),
  googleLinked: z.boolean().default(false),
  googleEmail: z.string().nullable().optional(),
  profilePhotoUrl: z.string().nullable().optional(),
  blockedUsers: z.array(z.string()).default([]),

  // Time-Banking Ledger & Peer Skill Badges
  timeCredits: z.number().default(2.0),
  creditLedger: z.array(z.any()).default([]),
  peerBadges: z.array(z.string()).default([]),

  // 3 Pathways: Online Platform Bookmarks & AI Storytelling Progress
  savedCourses: z.array(z.string()).default([]),
  storyProgress: z.any().optional()
});

export const userUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  neighborhood: z.string().min(1, 'Neighborhood is required'),
  bio: z.string().optional(),
  skillsOffered: z.array(skillSchema),
  skillsWanted: z.array(skillSchema),

  // Profile integrity & Location fields can be updated as well
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  isAndroidDevice: z.boolean().nullable().optional(),
  trustAgreement: z.boolean().nullable().optional(),
  addressMatchAgreement: z.boolean().nullable().optional(),
  skillAuthenticityAgreement: z.boolean().nullable().optional(),
  barterPreference: z.string().nullable().optional(),
  neighborhoodStatus: z.string().nullable().optional(),
  verificationType: z.string().nullable().optional(),
  badge: z.string().nullable().optional(),

  // Phone, Email OTP, LinkedIn & Profile fields
  phoneNumber: z.string().nullable().optional(),
  phoneVerified: z.boolean().optional(),
  emailVerified: z.boolean().optional(),
  linkedInId: z.string().nullable().optional(),
  googleLinked: z.boolean().optional(),
  googleEmail: z.string().nullable().optional(),
  profilePhotoUrl: z.string().nullable().optional(),
  blockedUsers: z.array(z.string()).default([]),

  // Time-Banking Ledger & Peer Skill Badges
  timeCredits: z.number().optional(),
  creditLedger: z.array(z.any()).optional(),
  peerBadges: z.array(z.string()).optional(),

  // 3 Pathways: Online Platform Bookmarks & AI Storytelling Progress
  savedCourses: z.array(z.string()).optional(),
  storyProgress: z.any().optional()
});

const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com', 'dispostable.com', 'mailinator.com', 'tempmail.com',
  'guerrillamail.com', '10minutemail.com', 'trashmail.com', 'tempmail.net',
  'fakemail.net', 'getnada.com', 'throwawaymail.com', 'sharklasers.com',
  'gmx.com', 'my10minutemail.com', 'burnermail.io', 'mailnesia.com'
]);

export function isDisposableEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return false;
  const domain = email.split('@').pop().toLowerCase().trim();
  return DISPOSABLE_DOMAINS.has(domain);
}

export const authSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters')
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
  rating: z.number().min(1).max(5).default(5),
  punctuality: z.number().min(1).max(5).optional(),
  skillQuality: z.number().min(1).max(5).optional(),
  communication: z.number().min(1).max(5).optional(),
  highlights: z.array(z.string()).default([]),
  awardedBadge: z.string().nullable().optional(),
  overallRating: z.number().min(1).max(5).optional(),
  calculatedRating: z.number().min(1).max(5).optional(),
  comment: z.string().default(''),
  
  // Dual Feedback System Fields
  privateFeedback: z.object({
    punctuality: z.number().optional(),
    skillQuality: z.number().optional(),
    communication: z.number().optional(),
    safetyMet: z.boolean().optional(),
    notes: z.string().optional()
  }).optional(),
  
  publicEndorsement: z.object({
    publicRating: z.number().min(1).max(5).optional(),
    selectedTags: z.array(z.string()).optional(),
    testimonialText: z.string().optional(),
    isPublic: z.boolean().default(true)
  }).optional(),

  isPublic: z.boolean().default(true)
});

export const resolveDisputeSchema = z.object({
  resolution: z.enum(['upheld', 'overturned'])
});

export const reportSchema = z.object({
  reportedUserId: z.string().min(1, 'Reported User ID is required'),
  reason: z.string().min(1, 'Reason is required'),
  description: z.string().default('')
});

