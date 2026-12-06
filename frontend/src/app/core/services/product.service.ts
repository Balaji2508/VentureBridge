import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Product,
  ProductCreateRequest,
  CustomerEnquiry,
  ProcurementRfp,
  ProcurementRfpCreateRequest
} from '../models/product.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getPublicProducts(category?: string, search?: string, page = 0, size = 12): Observable<ApiResponse<PagedResponse<Product>>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (category) params = params.set('categoryId', category);
    if (search) params = params.set('search', search);
    return this.http.get<ApiResponse<PagedResponse<Product>>>(`${this.apiUrl}/products/public`, { params });
  }

  getFeaturedProducts(): Observable<ApiResponse<Product[]>> {
    return this.http.get<ApiResponse<Product[]>>(`${this.apiUrl}/products/public/featured`);
  }

  getFounderProducts(): Observable<ApiResponse<Product[]>> {
    return this.http.get<ApiResponse<Product[]>>(`${this.apiUrl}/founder/products`);
  }

  createProduct(request: ProductCreateRequest): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(`${this.apiUrl}/founder/products`, request);
  }

  updateProduct(id: number, request: Partial<ProductCreateRequest>): Observable<ApiResponse<Product>> {
    return this.http.put<ApiResponse<Product>>(`${this.apiUrl}/founder/products/${id}`, request);
  }

  deleteProduct(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/founder/products/${id}`);
  }

  submitCustomerEnquiry(
    productId: number | null | undefined,
    message: string,
    startupId?: number | null,
    subject?: string
  ): Observable<ApiResponse<CustomerEnquiry>> {
    return this.http.post<ApiResponse<CustomerEnquiry>>(`${this.apiUrl}/customer/enquiries`, {
      productId: productId || null,
      startupId: startupId || null,
      subject,
      message
    });
  }

  getCustomerEnquiries(): Observable<ApiResponse<CustomerEnquiry[]>> {
    return this.http.get<ApiResponse<CustomerEnquiry[]>>(`${this.apiUrl}/customer/enquiries`);
  }

  getCustomerEnquiryDetail(id: number): Observable<ApiResponse<CustomerEnquiry>> {
    return this.http.get<ApiResponse<CustomerEnquiry>>(`${this.apiUrl}/customer/enquiries/${id}`);
  }

  submitCustomerRfp(request: ProcurementRfpCreateRequest): Observable<ApiResponse<ProcurementRfp>> {
    return this.http.post<ApiResponse<ProcurementRfp>>(`${this.apiUrl}/customer/procurement-queries`, request);
  }

  getCustomerRfps(): Observable<ApiResponse<ProcurementRfp[]>> {
    return this.http.get<ApiResponse<ProcurementRfp[]>>(`${this.apiUrl}/customer/procurement-queries`);
  }

  getCustomerRfpDetail(id: number): Observable<ApiResponse<ProcurementRfp>> {
    return this.http.get<ApiResponse<ProcurementRfp>>(`${this.apiUrl}/customer/procurement-queries/${id}`);
  }

  getFounderEnquiries(): Observable<ApiResponse<CustomerEnquiry[]>> {
    return this.http.get<ApiResponse<CustomerEnquiry[]>>(`${this.apiUrl}/founder/enquiries`);
  }

  getSavedProducts(): Observable<ApiResponse<Product[]>> {
    return this.http.get<ApiResponse<Product[]>>(`${this.apiUrl}/customer/saved-products`);
  }

  saveProduct(productId: number): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/customer/saved-products/${productId}`, {});
  }

  unsaveProduct(productId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/customer/saved-products/${productId}`);
  }
}
