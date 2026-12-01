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
  productId: number;
  productName: string;
  startupName: string;
  message: string;
  status: string;
  response?: string;
  createdAt: string;
}
