export interface Product {
  id: number;
  startupId: number;
  startupName?: string;
  founderId?: number;
  founderName?: string;
  name: string;
  slug?: string;
  tagline?: string;
  description: string;
  category?: string;
  categoryId?: number;
  categoryName?: string;
  pricingModel?: string;
  price?: number;
  startingPrice?: number;
  currency?: string;
  demoUrl?: string;
  demoVideoUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface ProductCreateRequest {
  startupId?: number;
  name: string;
  tagline?: string;
  description: string;
  category?: string;
  categoryId?: number;
  pricingModel?: string;
  price?: number;
  startingPrice?: number;
  currency?: string;
  demoUrl?: string;
  demoVideoUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  isActive?: boolean;
}

export interface CustomerEnquiry {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  startupId?: number | null;
  startupName: string;
  productId?: number | null;
  productName?: string | null;
  subject?: string | null;
  message: string;
  status: string;
  response?: string;
  createdAt: string;
}

export interface ProcurementRfpCreateRequest {
  subject: string;
  category: string;
  startupId?: number | null;
  productId?: number | null;
  description: string;
  quantity?: string;
  budgetInr?: number | null;
  timeline?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface ProcurementRfp {
  id: number;
  referenceId: string;
  customerId: number;
  startupId?: number | null;
  startupName?: string | null;
  productId?: number | null;
  productName?: string | null;
  subject: string;
  category: string;
  description: string;
  quantity?: string | null;
  budgetInr?: number | null;
  timeline?: string | null;
  status: string;
  adminResponse?: string | null;
  createdAt: string;
  updatedAt?: string;
}
