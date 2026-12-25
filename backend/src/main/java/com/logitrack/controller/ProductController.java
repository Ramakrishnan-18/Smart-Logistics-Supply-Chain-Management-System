package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.ProductRequest;
import com.logitrack.exception.BusinessException;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.Product;
import com.logitrack.repository.OrderRepository;
import com.logitrack.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public ProductController(ProductRepository productRepository, OrderRepository orderRepository) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping
    public List<Product> list(@RequestParam(required = false) String q,
                              @RequestParam(required = false) String category) {
        return productRepository.findAll().stream()
                .filter(p -> q == null || q.isBlank()
                        || p.getName().toLowerCase().contains(q.toLowerCase())
                        || p.getSku().toLowerCase().contains(q.toLowerCase()))
                .filter(p -> category == null || category.isBlank() || category.equals("ALL")
                        || p.getCategory().equalsIgnoreCase(category))
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    public Product create(@Valid @RequestBody ProductRequest req) {
        if (productRepository.existsBySkuIgnoreCase(req.sku())) {
            throw new BusinessException("Product SKU already exists: " + req.sku());
        }
        Product p = new Product();
        apply(p, req);
        return productRepository.save(p);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    public Product update(@PathVariable UUID id, @Valid @RequestBody ProductRequest req) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        apply(p, req);
        return productRepository.save(p);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER')")
    public void delete(@PathVariable UUID id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        if (orderRepository.existsBySku(p.getSku())) {
            throw new BusinessException("Cannot delete product linked to existing orders. Deactivate it instead.");
        }
        productRepository.delete(p);
    }

    private void apply(Product p, ProductRequest req) {
        p.setSku(req.sku().trim().toUpperCase());
        p.setName(req.name().trim());
        p.setCategory(req.category().trim());
        p.setDescription(req.description());
        p.setUnitPrice(req.unitPrice());
        p.setWeightKg(req.weightKg());
        p.setActive(req.active() == null || req.active());
    }
}
