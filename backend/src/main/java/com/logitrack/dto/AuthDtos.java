package com.logitrack.dto;

import com.logitrack.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            Role role
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record UserResponse(
            UUID id,
            String fullName,
            String email,
            Role role,
            boolean active
    ) {}

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            UserResponse user
    ) {}

    public record UpdateRoleRequest(Role role, Boolean active) {}
}
