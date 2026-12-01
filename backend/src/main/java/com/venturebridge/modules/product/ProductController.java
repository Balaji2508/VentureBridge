package com.venturebridge.modules.product;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.modules.customer.Enquiry;
import com.venturebridge.modules.customer.EnquiryRepository;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Products", description = "Product Management and Marketplace Discovery")
public class ProductController {

    private final ProductService productService;
    private final EnquiryRepository enquiryRepository;

    @GetMapping("/api/v1/products/public")
    @Operation(summary = "Explore B2B products in the marketplace")
    public ResponseEntity<ApiResponse<PagedResponse<ProductDto.Response>>> getPublicProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getPublicProducts(categoryId, search, page, size)));
    }

    @GetMapping("/api/v1/products/public/startup/{startupId}")
    @Operation(summary = "Get products by startup ID")
    public ResponseEntity<ApiResponse<List<ProductDto.Response>>> getProductsByStartup(@PathVariable Long startupId) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductsByStartup(startupId)));
    }

    @GetMapping("/api/v1/founder/products")
    @Operation(summary = "Get all products belonging to the authenticated founder")
    public ResponseEntity<ApiResponse<List<ProductDto.Response>>> getFounderProducts(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductsByFounder(principal.getId())));
    }

    @PostMapping("/api/v1/founder/products")
    @Operation(summary = "Add a new product under startup")
    public ResponseEntity<ApiResponse<ProductDto.Response>> createProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProductDto.CreateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Product created successfully", productService.createProduct(principal.getId(), request)));
    }

    @PutMapping("/api/v1/founder/products/{id}")
    @Operation(summary = "Update an existing product")
    public ResponseEntity<ApiResponse<ProductDto.Response>> updateProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody ProductDto.CreateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Product updated successfully", productService.updateProduct(principal.getId(), id, request)));
    }

    @DeleteMapping("/api/v1/founder/products/{id}")
    @Operation(summary = "Delete product")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        productService.deleteProduct(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Product deleted successfully", null));
    }

    @GetMapping("/api/v1/founder/enquiries")
    @Operation(summary = "Get incoming customer enquiries for founder's products")
    public ResponseEntity<ApiResponse<List<Enquiry>>> getFounderEnquiries(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(enquiryRepository.findByStartupFounderIdOrderByCreatedAtDesc(principal.getId())));
    }

    @PostMapping("/api/v1/customer/saved-products/{productId}")
    @Operation(summary = "Bookmark / save a product")
    public ResponseEntity<ApiResponse<Void>> saveProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        productService.saveProductForUser(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.ok("Product bookmarked", null));
    }

    @DeleteMapping("/api/v1/customer/saved-products/{productId}")
    @Operation(summary = "Remove product bookmark")
    public ResponseEntity<ApiResponse<Void>> unsaveProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        productService.unsaveProductForUser(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.ok("Product removed from bookmarks", null));
    }

    @GetMapping("/api/v1/customer/saved-products")
    @Operation(summary = "Get user's saved products")
    public ResponseEntity<ApiResponse<List<ProductDto.Response>>> getSavedProducts(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getSavedProducts(principal.getId())));
    }
}
