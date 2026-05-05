package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.NotificationDTO;
import com.sarthak.skillbuilder.entity.Notification;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.repository.NotificationRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock NotificationRepository notificationRepository;
    @Mock UserRepository         userRepository;

    @InjectMocks NotificationService notificationService;

    private User user;

    @BeforeEach
    void setUp() {
        user = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
    }

    // ── createNotification ───────────────────────────────────────────────────
    @Test
    void createNotification_knownUser_savesNotification() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        notificationService.createNotification(1L, "SESSION_BOOKED", "You have a new session", 10L);

        verify(notificationRepository).save(argThat(n ->
                n.getType().equals("SESSION_BOOKED") &&
                n.getMessage().equals("You have a new session") &&
                n.getRelatedEntityId().equals(10L) &&
                !n.isRead()
        ));
    }

    @Test
    void createNotification_unknownUser_doesNotSave() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        notificationService.createNotification(99L, "SESSION_BOOKED", "msg", 1L);

        verify(notificationRepository, never()).save(any());
    }

    // ── getNotificationsForUser ──────────────────────────────────────────────
    @Test
    void getNotificationsForUser_returnsMappedList() {
        Notification n = Notification.builder().id(1L).user(user).type("SESSION_CONFIRMED")
                .message("Session confirmed").relatedEntityId(5L)
                .read(false).createdAt(LocalDateTime.now()).build();
        when(notificationRepository.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(n));

        List<NotificationDTO> result = notificationService.getNotificationsForUser(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getType()).isEqualTo("SESSION_CONFIRMED");
        assertThat(result.get(0).isRead()).isFalse();
    }

    // ── getUnreadCount ───────────────────────────────────────────────────────
    @Test
    void getUnreadCount_returnsCorrectCount() {
        when(notificationRepository.countByUserIdAndReadFalse(1L)).thenReturn(3L);
        assertThat(notificationService.getUnreadCount(1L)).isEqualTo(3L);
    }

    // ── markRead ─────────────────────────────────────────────────────────────
    @Test
    void markRead_existingNotification_setsReadTrue() {
        Notification n = Notification.builder().id(1L).user(user).type("SESSION_CONFIRMED")
                .message("msg").read(false).createdAt(LocalDateTime.now()).build();
        when(notificationRepository.findById(1L)).thenReturn(Optional.of(n));

        notificationService.markRead(1L);

        assertThat(n.isRead()).isTrue();
        verify(notificationRepository).save(n);
    }

    @Test
    void markRead_unknownNotification_doesNothing() {
        when(notificationRepository.findById(99L)).thenReturn(Optional.empty());
        notificationService.markRead(99L);
        verify(notificationRepository, never()).save(any());
    }

    // ── markAllRead ──────────────────────────────────────────────────────────
    @Test
    void markAllRead_marksAllUnreadForUser() {
        notificationService.markAllRead(1L);
        verify(notificationRepository).markAllReadForUser(1L);
    }
}
