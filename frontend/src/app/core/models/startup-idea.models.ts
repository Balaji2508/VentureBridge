export type IdeaSubmissionStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export interface StartupIdea {
  id: number;
  founderId: number;
  startupId?: number | null;
  startupVerificationStatus?: string | null;

  // Section A: Basic Information
  startupName: string;
  tagline?: string;
  industry?: string;
  category?: string;
  startupStage?: string;
  location?: string;
  websiteUrl?: string;

  // Section B: Product or Startup Overview
  overview?: string;
  ideaOrigin?: string;
  problemSummary?: string;
  motivation?: string;
  uniqueValueProposition?: string;
  mainInnovation?: string;

  // Section C: Problem and Solution
  problemStatement?: string;
  marketChallenges?: string;
  proposedSolution?: string;
  howItWorks?: string;
  keyFeatures?: string;
  userBenefits?: string;

  // Section D: Target Market
  targetCustomers?: string;
  targetAudience?: string;
  marketSegment?: string;
  geographicMarket?: string;
  marketOpportunity?: string;
  competitors?: string;
  competitiveAdvantage?: string;

  // Section E: Business Model
  revenueModel?: string;
  pricingStrategy?: string;
  acquisitionStrategy?: string;
  growthStrategy?: string;
  currentTraction?: string;

  // Section F: Progress and Future Vision
  developmentStage?: string;
  achievements?: string;
  existingUsers?: string;
  futureRoadmap?: string;
  expansionPlans?: string;
  longTermVision?: string;

  // Section G: Founder Information
  founderName?: string;
  founderRole?: string;
  teamSize?: number;
  teamBackground?: string;
  relevantExperience?: string;

  // Section H: Investment Requirements (Optional, INR)
  investmentRequired?: boolean;
  investmentAmount?: number | null;
  fundUtilization?: string;
  preferredInvestorType?: string;
  fundingStage?: string;

  // Status & Review Metadata
  submissionStatus: IdeaSubmissionStatus;
  adminFeedback?: string;
  reviewedByUserId?: number | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  submittedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;

  // Engagement
  interestCount?: number;
  hasExpressedInterest?: boolean;
}

export interface StartupIdeaUpsertRequest {
  startupId?: number | null;
  startupName: string;
  tagline?: string;
  industry?: string;
  category?: string;
  startupStage?: string;
  location?: string;
  websiteUrl?: string;

  overview?: string;
  ideaOrigin?: string;
  problemSummary?: string;
  motivation?: string;
  uniqueValueProposition?: string;
  mainInnovation?: string;

  problemStatement?: string;
  marketChallenges?: string;
  proposedSolution?: string;
  howItWorks?: string;
  keyFeatures?: string;
  userBenefits?: string;

  targetCustomers?: string;
  targetAudience?: string;
  marketSegment?: string;
  geographicMarket?: string;
  marketOpportunity?: string;
  competitors?: string;
  competitiveAdvantage?: string;

  revenueModel?: string;
  pricingStrategy?: string;
  acquisitionStrategy?: string;
  growthStrategy?: string;
  currentTraction?: string;

  developmentStage?: string;
  achievements?: string;
  existingUsers?: string;
  futureRoadmap?: string;
  expansionPlans?: string;
  longTermVision?: string;

  founderName?: string;
  founderRole?: string;
  teamSize?: number;
  teamBackground?: string;
  relevantExperience?: string;

  investmentRequired?: boolean;
  investmentAmount?: number | null;
  fundUtilization?: string;
  preferredInvestorType?: string;
  fundingStage?: string;

  submitNow?: boolean;
}

export interface CustomerStartupIdea {
  id: number;
  founderId: number;
  startupId?: number | null;
  startupVerificationStatus?: string | null;
  startupName: string;
  tagline?: string;
  industry?: string;
  category?: string;
  startupStage?: string;
  location?: string;
  websiteUrl?: string;
  overview?: string;
  ideaOrigin?: string;
  problemSummary?: string;
  uniqueValueProposition?: string;
  mainInnovation?: string;
  problemStatement?: string;
  proposedSolution?: string;
  howItWorks?: string;
  keyFeatures?: string;
  userBenefits?: string;
  targetCustomers?: string;
  targetAudience?: string;
  marketSegment?: string;
  geographicMarket?: string;
  revenueModel?: string;
  developmentStage?: string;
  achievements?: string;
  existingUsers?: string;
  founderName?: string;
  founderRole?: string;
  teamSize?: number;
  submittedAt?: string;
  updatedAt?: string;
}
