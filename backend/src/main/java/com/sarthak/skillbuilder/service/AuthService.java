package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.config.PasswordUtil;
import com.sarthak.skillbuilder.dto.AuthResponse;
import com.sarthak.skillbuilder.dto.LoginRequest;
import com.sarthak.skillbuilder.dto.RegisterRequest;
import com.sarthak.skillbuilder.dto.UserAdminDTO;
import com.sarthak.skillbuilder.entity.MenteeProfile;
import com.sarthak.skillbuilder.entity.MentorProfile;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.DuplicateResourceException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.exception.UnauthorizedException;
import com.sarthak.skillbuilder.repository.MenteeProfileRepository;
import com.sarthak.skillbuilder.repository.MentorProfileRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import com.sarthak.skillbuilder.repository.NotificationRepository;
import com.sarthak.skillbuilder.repository.FeedbackRepository;
import com.sarthak.skillbuilder.repository.FavoriteMentorRepository;
import com.sarthak.skillbuilder.repository.ReportRepository;
import com.sarthak.skillbuilder.repository.ReviewRepository;
import com.sarthak.skillbuilder.repository.SessionNoteRepository;
import com.sarthak.skillbuilder.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final MentorProfileRepository mentorProfileRepository;
    private final MenteeProfileRepository menteeProfileRepository;
    private final EmailService emailService;
    private final NotificationRepository notificationRepository;
    private final FeedbackRepository feedbackRepository;
    private final FavoriteMentorRepository favoriteMentorRepository;
    private final ReportRepository reportRepository;
    private final ReviewRepository reviewRepository;
    private final SessionNoteRepository sessionNoteRepository;
    private final SessionRepository sessionRepository;

    @Transactional
    public AuthResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail()))
            throw new DuplicateResourceException(
                "Email already registered: " + request.getEmail());

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .password(PasswordUtil.encode(request.getPassword()))
                .role(request.getRole())
                .emailVerified(false)
                .active(true)
                .build();
        userRepository.save(user);
        log.info("New user registered: {} as {}", user.getEmail(), user.getRole());

        // Auto-create mentor profile
        if (user.getRole() == User.Role.MENTOR) {
            mentorProfileRepository.save(MentorProfile.builder()
                    .user(user)
                    .averageRating(0.0)
                    .totalSessions(0)
                    .totalReviews(0)
                    .build());
            log.info("Mentor profile auto-created for: {}", user.getEmail());
        }

        // Auto-create mentee profile
        if (user.getRole() == User.Role.MENTEE) {
            menteeProfileRepository.save(MenteeProfile.builder()
                    .user(user)
                    .build());
            log.info("Mentee profile auto-created for: {}", user.getEmail());
        }

        return AuthResponse.builder()
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .userId(user.getId())
                .build();
    }

    public AuthResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!PasswordUtil.matches(request.getPassword(), user.getPassword()))
            throw new UnauthorizedException("Invalid email or password");

        if (!user.isActive())
            throw new UnauthorizedException("Account is deactivated");

        log.info("User logged in: {} as {}", user.getEmail(), user.getRole());

        return AuthResponse.builder()
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .userId(user.getId())
                .profileImageUrl(user.getProfileImageUrl())
                .build();
    }

    @Transactional
    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email).orElse(null);
        // Silently succeed even if email not found — security best practice
        if (user == null) return;

        String token = UUID.randomUUID().toString().replace("-", "");
        user.setPasswordResetToken(token);
        user.setPasswordResetTokenExpiry(LocalDateTime.now().plusHours(1));
        userRepository.save(user);

        emailService.sendPasswordResetEmail(email, user.getFullName(), token);
        log.info("Password reset token generated for: {}", email);
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        User user = userRepository.findByPasswordResetToken(token)
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset link."));

        if (user.getPasswordResetTokenExpiry() == null ||
            user.getPasswordResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Reset link has expired. Please request a new one.");
        }

        user.setPassword(PasswordUtil.encode(newPassword));
        user.setPasswordResetToken(null);
        user.setPasswordResetTokenExpiry(null);
        userRepository.save(user);
        log.info("Password reset completed for: {}", user.getEmail());
    }

    @Transactional
    public void updateProfileImage(Long userId, String imageUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        user.setProfileImageUrl(imageUrl);
        userRepository.save(user);
    }

    // ── Admin: User Management ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<UserAdminDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(u -> UserAdminDTO.builder()
                        .id(u.getId()).fullName(u.getFullName()).email(u.getEmail())
                        .role(u.getRole().name()).active(u.isActive())
                        .emailVerified(u.isEmailVerified()).createdAt(u.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public UserAdminDTO setUserActiveStatus(Long userId, boolean active) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        user.setActive(active);
        userRepository.save(user);
        log.info("Admin: user {} {} active status → {}", userId, user.getEmail(), active);
        return UserAdminDTO.builder()
                .id(user.getId()).fullName(user.getFullName()).email(user.getEmail())
                .role(user.getRole().name()).active(user.isActive())
                .emailVerified(user.isEmailVerified()).createdAt(user.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // Delete child records in FK-safe order before removing the user
        sessionNoteRepository.deleteByMentee(user);
        reviewRepository.deleteByMentorOrMentee(user, user);
        sessionRepository.deleteByMentorOrMentee(user, user);
        notificationRepository.deleteByUserId(userId);
        reportRepository.deleteByReporterOrReportedUser(user, user);
        feedbackRepository.deleteByUserId(userId);
        favoriteMentorRepository.deleteByMenteeOrMentor(user, user);
        menteeProfileRepository.findByUserId(userId).ifPresent(menteeProfileRepository::delete);
        mentorProfileRepository.findByUserId(userId).ifPresent(mentorProfileRepository::delete);

        userRepository.delete(user);
        log.info("Admin: user {} {} permanently deleted", userId, user.getEmail());
    }
}
