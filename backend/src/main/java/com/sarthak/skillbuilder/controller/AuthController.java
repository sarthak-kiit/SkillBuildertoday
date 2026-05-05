package com.sarthak.skillbuilder.controller;

import com.sarthak.skillbuilder.dto.AuthResponse;
import com.sarthak.skillbuilder.dto.LoginRequest;
import com.sarthak.skillbuilder.dto.RegisterRequest;
import com.sarthak.skillbuilder.dto.UserAdminDTO;
import com.sarthak.skillbuilder.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout() {
        return ResponseEntity.ok("Logged out successfully");
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(@RequestBody Map<String, String> body) {
        authService.forgotPassword(body.get("email"));
        return ResponseEntity.ok("If an account with that email exists, a reset link has been sent.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(@RequestBody Map<String, String> body) {
        authService.resetPassword(body.get("token"), body.get("newPassword"));
        return ResponseEntity.ok("Password reset successfully. You can now log in.");
    }

    @PutMapping("/profile-image/{userId}")
    public ResponseEntity<String> updateProfileImage(@PathVariable Long userId, @RequestBody Map<String, String> body) {
        authService.updateProfileImage(userId, body.get("imageUrl"));
        return ResponseEntity.ok("Profile image updated.");
    }

    // ── Admin: User Management ────────────────────────────────────────────────
    @GetMapping("/admin/users")
    public ResponseEntity<List<UserAdminDTO>> getAllUsers() {
        return ResponseEntity.ok(authService.getAllUsers());
    }

    @PutMapping("/admin/users/{userId}/deactivate")
    public ResponseEntity<UserAdminDTO> deactivateUser(@PathVariable Long userId) {
        return ResponseEntity.ok(authService.setUserActiveStatus(userId, false));
    }

    @PutMapping("/admin/users/{userId}/reactivate")
    public ResponseEntity<UserAdminDTO> reactivateUser(@PathVariable Long userId) {
        return ResponseEntity.ok(authService.setUserActiveStatus(userId, true));
    }

    @DeleteMapping("/admin/users/{userId}")
    public ResponseEntity<String> deleteUser(@PathVariable Long userId) {
        authService.deleteUser(userId);
        return ResponseEntity.ok("User deleted.");
    }
}
