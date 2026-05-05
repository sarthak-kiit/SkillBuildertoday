package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.SessionDTO;
import com.sarthak.skillbuilder.dto.SessionRequestDTO;
import com.sarthak.skillbuilder.entity.Session;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.*;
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
class SessionServiceTest {

    @Mock SessionRepository       sessionRepository;
    @Mock UserRepository          userRepository;
    @Mock EmailService            emailService;
    @Mock MentorProfileRepository mentorProfileRepository;
    @Mock NotificationService     notificationService;
    @Mock ReviewRepository        reviewRepository;

    @InjectMocks SessionService sessionService;

    private User mentee;
    private User mentor;

    @BeforeEach
    void setUp() {
        mentee = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        mentor = User.builder().id(2L).fullName("Bob").email("bob@t.com")
                .role(User.Role.MENTOR).active(true).build();
    }

    // ── bookSession ──────────────────────────────────────────────────────────
    @Test
    void bookSession_valid_createsSession() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));
        Session saved = Session.builder().id(10L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(1)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.save(any())).thenReturn(saved);

        SessionRequestDTO req = SessionRequestDTO.builder()
                .mentorId(2L).scheduledAt(LocalDateTime.now().plusDays(1)).durationMinutes(60).build();
        SessionDTO result = sessionService.bookSession(1L, req);

        assertThat(result.getStatus()).isEqualTo("PENDING");
        verify(notificationService).createNotification(eq(2L), eq("SESSION_BOOKED"), anyString(), eq(10L));
    }

    @Test
    void bookSession_pastDate_throwsBadRequest() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));

        SessionRequestDTO req = SessionRequestDTO.builder()
                .mentorId(2L).scheduledAt(LocalDateTime.now().minusDays(1)).durationMinutes(60).build();
        assertThatThrownBy(() -> sessionService.bookSession(1L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("future");
    }

    @Test
    void bookSession_mentorNotFound_throwsNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        SessionRequestDTO req = SessionRequestDTO.builder()
                .mentorId(99L).scheduledAt(LocalDateTime.now().plusDays(1)).build();
        assertThatThrownBy(() -> sessionService.bookSession(1L, req))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void bookSession_mentorRoleWrong_throwsBadRequest() {
        User notAMentor = User.builder().id(3L).role(User.Role.MENTEE).active(true).fullName("X").email("x@t.com").build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(3L)).thenReturn(Optional.of(notAMentor));

        SessionRequestDTO req = SessionRequestDTO.builder()
                .mentorId(3L).scheduledAt(LocalDateTime.now().plusDays(1)).build();
        assertThatThrownBy(() -> sessionService.bookSession(1L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("not a mentor");
    }

    // ── getSessionsForUser ───────────────────────────────────────────────────
    @Test
    void getSessionsForUser_returnsMappedList() {
        Session s = Session.builder().id(10L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(1)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findAllForUser(1L)).thenReturn(List.of(s));
        when(reviewRepository.findBySessionId(10L)).thenReturn(Optional.empty());

        List<SessionDTO> result = sessionService.getSessionsForUser(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getId()).isEqualTo(10L);
    }

    // ── confirmSession ───────────────────────────────────────────────────────
    @Test
    void confirmSession_pendingSession_setsConfirmed() {
        Session pending = Session.builder().id(11L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(11L)).thenReturn(Optional.of(pending));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(11L)).thenReturn(Optional.empty());

        SessionDTO result = sessionService.confirmSession(11L);

        assertThat(result.getStatus()).isEqualTo("CONFIRMED");
        verify(emailService).sendSessionConfirmation(any());
        verify(notificationService, times(2)).createNotification(anyLong(), eq("SESSION_CONFIRMED"), anyString(), eq(11L));
    }

    @Test
    void confirmSession_rescheduledSession_setsConfirmed() {
        Session rescheduled = Session.builder().id(11L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.RESCHEDULED).build();
        when(sessionRepository.findByIdWithUsers(11L)).thenReturn(Optional.of(rescheduled));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(11L)).thenReturn(Optional.empty());

        SessionDTO result = sessionService.confirmSession(11L);

        assertThat(result.getStatus()).isEqualTo("CONFIRMED");
    }

    @Test
    void confirmSession_alreadyConfirmed_throwsBadRequest() {
        Session confirmed = Session.builder().id(11L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.CONFIRMED).build();
        when(sessionRepository.findByIdWithUsers(11L)).thenReturn(Optional.of(confirmed));

        assertThatThrownBy(() -> sessionService.confirmSession(11L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("pending sessions");
    }

    // ── rejectSession ─────────────────────────────────────────────────────────
    @Test
    void rejectSession_pendingSession_setsRejected() {
        Session pending = Session.builder().id(12L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(12L)).thenReturn(Optional.of(pending));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(12L)).thenReturn(Optional.empty());

        SessionDTO result = sessionService.rejectSession(12L, "Not available that day");

        assertThat(result.getStatus()).isEqualTo("REJECTED");
        verify(emailService).sendSessionRejection(any());
        verify(notificationService).createNotification(eq(mentee.getId()), eq("SESSION_REJECTED"), anyString(), eq(12L));
    }

    @Test
    void rejectSession_confirmedSession_throwsBadRequest() {
        Session confirmed = Session.builder().id(12L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.CONFIRMED).build();
        when(sessionRepository.findByIdWithUsers(12L)).thenReturn(Optional.of(confirmed));

        assertThatThrownBy(() -> sessionService.rejectSession(12L, "reason"))
                .isInstanceOf(BadRequestException.class);
    }

    // ── rescheduleSession ─────────────────────────────────────────────────────
    @Test
    void rescheduleSession_valid_setsRescheduledWithNewTime() {
        Session pending = Session.builder().id(13L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(3)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(13L)).thenReturn(Optional.of(pending));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(13L)).thenReturn(Optional.empty());

        SessionRequestDTO req = SessionRequestDTO.builder()
                .scheduledAt(LocalDateTime.now().plusDays(5)).durationMinutes(90).build();
        SessionDTO result = sessionService.rescheduleSession(13L, req);

        assertThat(result.getStatus()).isEqualTo("RESCHEDULED");
        assertThat(result.getDurationMinutes()).isEqualTo(90);
        verify(emailService).sendSessionRescheduled(any());
    }

    @Test
    void rescheduleSession_within24Hours_throwsBadRequest() {
        Session imminent = Session.builder().id(13L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusHours(12)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(13L)).thenReturn(Optional.of(imminent));

        SessionRequestDTO req = SessionRequestDTO.builder()
                .scheduledAt(LocalDateTime.now().plusDays(2)).build();
        assertThatThrownBy(() -> sessionService.rescheduleSession(13L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("24 hours");
    }

    // ── cancelSession ─────────────────────────────────────────────────────────
    @Test
    void cancelSession_pendingSession_setsCancelled() {
        Session pending = Session.builder().id(14L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(14L)).thenReturn(Optional.of(pending));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(14L)).thenReturn(Optional.empty());

        SessionDTO result = sessionService.cancelSession(14L);

        assertThat(result.getStatus()).isEqualTo("CANCELLED");
        verify(emailService).sendSessionCancellation(any());
    }

    @Test
    void cancelSession_alreadyCancelledSession_throwsBadRequest() {
        Session cancelled = Session.builder().id(14L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(2)).durationMinutes(60)
                .status(Session.SessionStatus.CANCELLED).build();
        when(sessionRepository.findByIdWithUsers(14L)).thenReturn(Optional.of(cancelled));

        assertThatThrownBy(() -> sessionService.cancelSession(14L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void cancelSession_completedSession_throwsBadRequest() {
        Session completed = Session.builder().id(14L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().minusDays(1)).durationMinutes(60)
                .status(Session.SessionStatus.COMPLETED).build();
        when(sessionRepository.findByIdWithUsers(14L)).thenReturn(Optional.of(completed));

        assertThatThrownBy(() -> sessionService.cancelSession(14L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void cancelSession_confirmedWithin24Hours_throwsBadRequest() {
        Session confirmed = Session.builder().id(14L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusHours(6)).durationMinutes(60)
                .status(Session.SessionStatus.CONFIRMED).build();
        when(sessionRepository.findByIdWithUsers(14L)).thenReturn(Optional.of(confirmed));

        assertThatThrownBy(() -> sessionService.cancelSession(14L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("24 hours");
    }

    // ── completeSession ───────────────────────────────────────────────────────
    @Test
    void completeSession_confirmedByCorrectMentor_setsCompleted() {
        Session confirmed = Session.builder().id(15L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().minusHours(2)).durationMinutes(60)
                .status(Session.SessionStatus.CONFIRMED).build();
        when(sessionRepository.findByIdWithUsers(15L)).thenReturn(Optional.of(confirmed));
        when(sessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.findBySessionId(15L)).thenReturn(Optional.empty());

        SessionDTO result = sessionService.completeSession(15L, 2L);

        assertThat(result.getStatus()).isEqualTo("COMPLETED");
    }

    @Test
    void completeSession_wrongMentorId_throwsBadRequest() {
        Session confirmed = Session.builder().id(15L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().minusHours(2)).durationMinutes(60)
                .status(Session.SessionStatus.CONFIRMED).build();
        when(sessionRepository.findByIdWithUsers(15L)).thenReturn(Optional.of(confirmed));

        assertThatThrownBy(() -> sessionService.completeSession(15L, 99L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("mentor of this session");
    }

    @Test
    void completeSession_pendingSession_throwsBadRequest() {
        Session pending = Session.builder().id(15L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().plusDays(1)).durationMinutes(60)
                .status(Session.SessionStatus.PENDING).build();
        when(sessionRepository.findByIdWithUsers(15L)).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> sessionService.completeSession(15L, 2L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("confirmed sessions");
    }
}
