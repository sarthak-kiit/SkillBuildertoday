package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.config.PasswordUtil;
import com.sarthak.skillbuilder.dto.AuthResponse;
import com.sarthak.skillbuilder.dto.LoginRequest;
import com.sarthak.skillbuilder.dto.RegisterRequest;
import com.sarthak.skillbuilder.dto.UserAdminDTO;
import com.sarthak.skillbuilder.entity.User;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock UserRepository              userRepository;
    @Mock MentorProfileRepository     mentorProfileRepository;
    @Mock MenteeProfileRepository     menteeProfileRepository;
    @Mock EmailService                emailService;
    @Mock NotificationRepository      notificationRepository;
    @Mock FeedbackRepository          feedbackRepository;
    @Mock FavoriteMentorRepository    favoriteMentorRepository;
    @Mock ReportRepository            reportRepository;
    @Mock ReviewRepository            reviewRepository;
    @Mock SessionNoteRepository       sessionNoteRepository;
    @Mock SessionRepository           sessionRepository;

    @InjectMocks AuthService authService;

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L).fullName("Alice").email("alice@test.com")
                .password(PasswordUtil.encode("secret"))
                .role(User.Role.MENTEE)
                .active(true).emailVerified(false)
                .build();
    }

    // ── register ────────────────────────────────────────────────────────────
    @Test
    void register_newMentee_createsUserAndProfile() {
        when(userRepository.existsByEmail("alice@test.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        RegisterRequest req = new RegisterRequest("Alice", "alice@test.com", "secret", User.Role.MENTEE);
        AuthResponse resp = authService.register(req);

        assertThat(resp.getEmail()).isEqualTo("alice@test.com");
        verify(menteeProfileRepository).save(any());
        verify(mentorProfileRepository, never()).save(any());
    }

    @Test
    void register_newMentor_createsMentorProfile() {
        User mentor = User.builder().id(2L).fullName("Bob").email("bob@test.com")
                .password(PasswordUtil.encode("pw")).role(User.Role.MENTOR)
                .active(true).emailVerified(false).build();
        when(userRepository.existsByEmail("bob@test.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenReturn(mentor);

        RegisterRequest req = new RegisterRequest("Bob", "bob@test.com", "pw", User.Role.MENTOR);
        authService.register(req);

        verify(mentorProfileRepository).save(any());
        verify(menteeProfileRepository, never()).save(any());
    }

    @Test
    void register_duplicateEmail_throwsDuplicateResourceException() {
        when(userRepository.existsByEmail("alice@test.com")).thenReturn(true);
        RegisterRequest req = new RegisterRequest("Alice", "alice@test.com", "pw", User.Role.MENTEE);
        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(DuplicateResourceException.class);
    }

    // ── login ────────────────────────────────────────────────────────────────
    @Test
    void login_validCredentials_returnsAuthResponse() {
        when(userRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(testUser));

        LoginRequest req = new LoginRequest("alice@test.com", "secret");
        AuthResponse resp = authService.login(req);

        assertThat(resp.getEmail()).isEqualTo("alice@test.com");
        assertThat(resp.getRole()).isEqualTo("MENTEE");
    }

    @Test
    void login_wrongPassword_throwsUnauthorizedException() {
        when(userRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(testUser));
        LoginRequest req = new LoginRequest("alice@test.com", "wrongpassword");
        assertThatThrownBy(() -> authService.login(req))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_inactiveUser_throwsUnauthorizedException() {
        testUser.setActive(false);
        when(userRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(testUser));
        LoginRequest req = new LoginRequest("alice@test.com", "secret");
        assertThatThrownBy(() -> authService.login(req))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("deactivated");
    }

    @Test
    void login_unknownEmail_throwsUnauthorizedException() {
        when(userRepository.findByEmail("nobody@test.com")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@test.com", "pw")))
                .isInstanceOf(UnauthorizedException.class);
    }

    // ── updateProfileImage ───────────────────────────────────────────────────
    @Test
    void updateProfileImage_existingUser_setsImage() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        authService.updateProfileImage(1L, "data:image/png;base64,abc");
        assertThat(testUser.getProfileImageUrl()).isEqualTo("data:image/png;base64,abc");
        verify(userRepository).save(testUser);
    }

    @Test
    void updateProfileImage_unknownUser_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> authService.updateProfileImage(99L, "x"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── admin: getAllUsers ───────────────────────────────────────────────────
    @Test
    void getAllUsers_returnsMappedDTOs() {
        when(userRepository.findAll()).thenReturn(List.of(testUser));
        List<UserAdminDTO> result = authService.getAllUsers();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getEmail()).isEqualTo("alice@test.com");
    }

    // ── admin: setUserActiveStatus ───────────────────────────────────────────
    @Test
    void deactivateUser_setsActiveToFalse() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        UserAdminDTO result = authService.setUserActiveStatus(1L, false);
        assertThat(result.isActive()).isFalse();
        verify(userRepository).save(testUser);
    }

    // ── admin: deleteUser ───────────────────────────────────────────────────
    @Test
    void deleteUser_existingUser_callsDelete() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        authService.deleteUser(1L);
        verify(userRepository).delete(testUser);
    }

    @Test
    void deleteUser_unknownUser_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> authService.deleteUser(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
