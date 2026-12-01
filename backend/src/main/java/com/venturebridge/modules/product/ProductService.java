package com.venturebridge.modules.product;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.startup.Category;
import com.venturebridge.modules.startup.CategoryRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final StartupRepository startupRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final SavedProductRepository savedProductRepository;

    @Transactional
    public ProductDto.Response createProduct(Long founderId, ProductDto.CreateRequest request) {
        Startup startup;
        if (request.getStartupId() != null) {
            startup = startupRepository.findById(request.getStartupId())
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", request.getStartupId()));
            if (!startup.getFounder().getId().equals(founderId)) {
                throw new BadRequestException("You do not own this startup.");
            }
        } else {
            List<Startup> founderStartups = startupRepository.findByFounderId(founderId);
            if (founderStartups.isEmpty()) {
                throw new BadRequestException("You must register a startup before adding products.");
            }
            startup = founderStartups.get(0);
        }

        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId()).orElse(null);
        }

        BigDecimal effectivePrice = request.getEffectivePrice();
        String effectiveDemoUrl = request.getEffectiveDemoUrl();

        Product product = Product.builder()
                .startup(startup)
                .category(category)
                .name(request.getName())
                .tagline(request.getTagline())
                .description(request.getDescription())
                .thumbnailUrl(request.getThumbnailUrl())
                .galleryJson(request.getGalleryJson())
                .pricingModel(request.getPricingModel() != null ? request.getPricingModel() : "Subscription")
                .startingPrice(effectivePrice)
                .demoVideoUrl(effectiveDemoUrl)
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        product = productRepository.save(product);
        return mapToDto(product);
    }

    @Transactional
    public ProductDto.Response updateProduct(Long founderId, Long productId, ProductDto.CreateRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (!product.getStartup().getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not own this product.");
        }

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId()).orElse(null);
            product.setCategory(category);
        }

        if (request.getName() != null) product.setName(request.getName());
        if (request.getTagline() != null) product.setTagline(request.getTagline());
        if (request.getDescription() != null) product.setDescription(request.getDescription());
        if (request.getThumbnailUrl() != null) product.setThumbnailUrl(request.getThumbnailUrl());
        if (request.getGalleryJson() != null) product.setGalleryJson(request.getGalleryJson());
        if (request.getPricingModel() != null) product.setPricingModel(request.getPricingModel());

        BigDecimal effectivePrice = request.getEffectivePrice();
        if (effectivePrice != null && effectivePrice.compareTo(BigDecimal.ZERO) > 0) {
            product.setStartingPrice(effectivePrice);
        }

        String effectiveDemoUrl = request.getEffectiveDemoUrl();
        if (effectiveDemoUrl != null) {
            product.setDemoVideoUrl(effectiveDemoUrl);
        }

        if (request.getIsActive() != null) {
            product.setIsActive(request.getIsActive());
        }

        product = productRepository.save(product);
        return mapToDto(product);
    }

    @Transactional
    public void deleteProduct(Long founderId, Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (!product.getStartup().getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to delete this product.");
        }

        productRepository.delete(product);
    }

    @Transactional(readOnly = true)
    public List<ProductDto.Response> getProductsByFounder(Long founderId) {
        return productRepository.findByStartupFounderId(founderId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDto.Response> getProductsByStartup(Long startupId) {
        return productRepository.findByStartupId(startupId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductDto.Response> getPublicProducts(Long categoryId, String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Product> productPage;

        if (categoryId != null) {
            productPage = productRepository.findByCategoryIdAndIsActiveTrue(categoryId, pageable);
        } else if (search != null && !search.isBlank()) {
            productPage = productRepository.findByNameContainingIgnoreCaseAndIsActiveTrue(search, pageable);
        } else {
            productPage = productRepository.findByIsActiveTrue(pageable);
        }

        return PagedResponse.from(productPage.map(this::mapToDto));
    }

    @Transactional
    public void saveProductForUser(Long userId, Long productId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (!savedProductRepository.existsByUserIdAndProductId(userId, productId)) {
            SavedProduct saved = SavedProduct.builder().user(user).product(product).build();
            savedProductRepository.save(saved);
        }
    }

    @Transactional
    public void unsaveProductForUser(Long userId, Long productId) {
        savedProductRepository.deleteByUserIdAndProductId(userId, productId);
    }

    @Transactional(readOnly = true)
    public List<ProductDto.Response> getSavedProducts(Long userId) {
        return savedProductRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(s -> mapToDto(s.getProduct()))
                .collect(Collectors.toList());
    }

    public ProductDto.Response mapToDto(Product p) {
        Long founderId = null;
        String founderName = null;
        if (p.getStartup() != null && p.getStartup().getFounder() != null) {
            founderId = p.getStartup().getFounder().getId();
            founderName = p.getStartup().getFounder().getFullName();
        }

        return ProductDto.Response.builder()
                .id(p.getId())
                .startupId(p.getStartup().getId())
                .startupName(p.getStartup().getName())
                .founderId(founderId)
                .founderName(founderName)
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .name(p.getName())
                .tagline(p.getTagline())
                .description(p.getDescription())
                .thumbnailUrl(p.getThumbnailUrl())
                .galleryJson(p.getGalleryJson())
                .pricingModel(p.getPricingModel())
                .startingPrice(p.getStartingPrice())
                .price(p.getStartingPrice())
                .demoVideoUrl(p.getDemoVideoUrl())
                .demoUrl(p.getDemoVideoUrl())
                .isActive(p.getIsActive())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
