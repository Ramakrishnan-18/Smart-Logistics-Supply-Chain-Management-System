package com.logitrack.controller;

import com.logitrack.dto.AuthDtos.UpdateRoleRequest;
import com.logitrack.dto.AuthDtos.UserResponse;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.User;
import com.logitrack.repository.UserRepository;
import com.logitrack.service.AuthService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER')")
    public List<UserResponse> listAll() {
        return userRepository.findAll().stream().map(AuthService::toUserResponse).toList();
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse updateRole(@PathVariable UUID id, @RequestBody UpdateRoleRequest req) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        if (req.role() != null) u.setRole(req.role());
        if (req.active() != null) u.setActive(req.active());
        return AuthService.toUserResponse(userRepository.save(u));
    }
}
