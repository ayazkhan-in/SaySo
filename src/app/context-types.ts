import type { User } from "@supabase/supabase-js";
import type {
  AccentKey,
  AppTab,
  BackendModeInfo,
  Business,
  BusinessPulse,
  OnboardingDraft,
  ReviewRecord,
  StoryDraft,
  SyncResult,
  WebSummary,
} from "@/types/sayso";

export interface SaySoAppContextValue {
  backend: BackendModeInfo;
  user: User | null;
  authLoading: boolean;
  business: Business | null;
  businesses: Business[];
  pulse: BusinessPulse | null;
  reviews: ReviewRecord[];
  webSummary: WebSummary | null;
  loadingData: boolean;
  syncing: boolean;
  analyzingWeb: boolean;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onboardingDraft: OnboardingDraft | null;
  setOnboardingDraft: (draft: OnboardingDraft | null) => void;
  storyDraft: StoryDraft | null;
  setStoryDraft: (draft: StoryDraft | null) => void;
  openCreateWithReview: (review: ReviewRecord) => void;
  showToast: (message: string) => void;
  refreshBusinessData: (businessId?: string) => Promise<void>;
  selectBusiness: (businessId: string) => Promise<void>;
  syncNow: (options?: { maxReviews?: number }) => Promise<SyncResult | null>;
  refreshWebSummary: () => Promise<WebSummary | null>;
  updateBusinessSettings: (patch: {
    accent_color?: AccentKey;
    logo_url?: string | null;
    first_name_initial_only?: boolean;
    auto_scrub_clinic_details?: boolean;
  }) => Promise<void>;
  uploadBrandLogo: (file: File) => Promise<string | null>;
  deleteActiveBusiness: () => Promise<void>;
  toggleDemoLowVolume: () => Promise<void>;
  completeOnboarding: (draft: OnboardingDraft) => Promise<Business>;
  signInWithGoogle: () => Promise<{ error?: string | undefined }>;
  signInWithEmailOtp: (email: string) => Promise<{ error?: string | undefined; sent?: boolean }>;
  signOut: () => Promise<void>;
}
