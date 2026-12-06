export type Role = 'ROLE_FOUNDER' | 'ROLE_INVESTOR' | 'ROLE_CUSTOMER' | 'ROLE_ADMIN';

export interface User {
  id: number;
  firstName?: string;
  lastName?: string;
  fullName: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  primaryRole: 'FOUNDER' | 'INVESTOR' | 'CUSTOMER' | 'ADMIN' | Role;
  roles: Role[];
  state?: string;
  city?: string;
  pincode?: string;
  companyName?: string;
  gstin?: string;
  businessAddress?: string;
  isVerified?: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  token?: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  role: 'FOUNDER' | 'INVESTOR' | 'CUSTOMER';
  state?: string;
  city?: string;
  pincode?: string;
  companyOrFirmName?: string;
  bio?: string;
}
