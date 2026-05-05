package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.EngagementMetricsDTO;
import com.sarthak.skillbuilder.dto.SkillAnalyticsDTO;
import com.sarthak.skillbuilder.entity.Session;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminAnalyticsServiceTest {

    @Mock MenteeDesiredSkillRepository desiredSkillRepository;
    @Mock MentorSkillRepository        mentorSkillRepository;
    @Mock SessionNoteRepository        sessionNoteRepository;
    @Mock SessionRepository            sessionRepository;
    @Mock UserRepository               userRepository;

    @InjectMocks AdminAnalyticsService adminAnalyticsService;

    // ── getTopRequestedSkills ────────────────────────────────────────────────
    @Test
    void getTopRequestedSkills_noFilter_returnsEnrichedList() {
        List<Object[]> rows = List.of(
                new Object[]{"Java", 10L},
                new Object[]{"Python", 7L}
        );
        when(desiredSkillRepository.findTopRequestedSkills(null)).thenReturn(rows);
        when(sessionNoteRepository.findAllSkillTagStrings()).thenReturn(List.of("Java,Spring Boot"));
        when(mentorSkillRepository.findSkillSupplyCount())
                .thenReturn(List.of(new Object[]{"Java", 3L}, new Object[]{"Python", 1L}));

        List<SkillAnalyticsDTO> result = adminAnalyticsService.getTopRequestedSkills(null);

        assertThat(result).hasSize(2);
        SkillAnalyticsDTO javaDto = result.get(0);
        assertThat(javaDto.getSkillName()).isEqualTo("Java");
        assertThat(javaDto.getRequestCount()).isEqualTo(10L);
        assertThat(javaDto.getSessionCount()).isEqualTo(1L); // "Java" appears once in CSV
        assertThat(javaDto.getMentorCount()).isEqualTo(3L);
    }

    @Test
    void getTopRequestedSkills_withPeriodFilter_passesDateToRepository() {
        when(desiredSkillRepository.findTopRequestedSkills(any(LocalDateTime.class))).thenReturn(List.of());
        when(sessionNoteRepository.findAllSkillTagStrings()).thenReturn(List.of());
        when(mentorSkillRepository.findSkillSupplyCount()).thenReturn(List.of());

        List<SkillAnalyticsDTO> result = adminAnalyticsService.getTopRequestedSkills("week");

        assertThat(result).isEmpty();
        // Verify a non-null cutoff was passed (not null)
        verify(desiredSkillRepository).findTopRequestedSkills(argThat(since -> since != null));
    }

    @Test
    void getTopRequestedSkills_unknownPeriod_treatsAsAllTime() {
        when(desiredSkillRepository.findTopRequestedSkills(null)).thenReturn(List.of());
        when(sessionNoteRepository.findAllSkillTagStrings()).thenReturn(List.of());
        when(mentorSkillRepository.findSkillSupplyCount()).thenReturn(List.of());

        adminAnalyticsService.getTopRequestedSkills("unknown_value");

        verify(desiredSkillRepository).findTopRequestedSkills(null);
    }

    // ── getUserEngagementMetrics ─────────────────────────────────────────────
    @Test
    void getUserEngagementMetrics_noSessions_returnsZeroRateAndCounts() {
        when(sessionRepository.findAll()).thenReturn(List.of());
        when(userRepository.count()).thenReturn(5L);
        when(userRepository.findAll()).thenReturn(List.of());

        EngagementMetricsDTO result = adminAnalyticsService.getUserEngagementMetrics();

        assertThat(result.getTotalSessions()).isEqualTo(0L);
        assertThat(result.getCompletedSessions()).isEqualTo(0L);
        assertThat(result.getCancelledSessions()).isEqualTo(0L);
        assertThat(result.getSessionCompletionRate()).isEqualTo(0.0);
        assertThat(result.getAvgSessionDurationMinutes()).isEqualTo(0.0);
        assertThat(result.getTotalUsers()).isEqualTo(5L);
        assertThat(result.getActiveUsersLast24h()).isEqualTo(0);
        assertThat(result.getActiveUsersLast7d()).isEqualTo(0);
        assertThat(result.getActiveUsersLast30d()).isEqualTo(0);
    }

    @Test
    void getUserEngagementMetrics_withSessions_calculatesCompletionRateCorrectly() {
        User mentee = User.builder().id(1L).role(User.Role.MENTEE).build();
        User mentor = User.builder().id(2L).role(User.Role.MENTOR).build();

        Session completed = Session.builder()
                .id(10L).mentee(mentee).mentor(mentor)
                .status(Session.SessionStatus.COMPLETED)
                .scheduledAt(LocalDateTime.now().minusHours(1))
                .durationMinutes(60).build();
        Session cancelled = Session.builder()
                .id(11L).mentee(mentee).mentor(mentor)
                .status(Session.SessionStatus.CANCELLED)
                .scheduledAt(LocalDateTime.now().minusHours(2))
                .durationMinutes(null).build();

        when(sessionRepository.findAll()).thenReturn(List.of(completed, cancelled));
        when(userRepository.count()).thenReturn(10L);
        when(userRepository.findAll()).thenReturn(List.of());

        EngagementMetricsDTO result = adminAnalyticsService.getUserEngagementMetrics();

        assertThat(result.getTotalSessions()).isEqualTo(2L);
        assertThat(result.getCompletedSessions()).isEqualTo(1L);
        assertThat(result.getCancelledSessions()).isEqualTo(1L);
        // completionRate = 1/(1+1)*100 = 50.0
        assertThat(result.getSessionCompletionRate()).isEqualTo(50.0);
        assertThat(result.getAvgSessionDurationMinutes()).isEqualTo(60.0);
    }

    @Test
    void getUserEngagementMetrics_recentSession_countedInActiveUsers() {
        User mentee = User.builder().id(1L).role(User.Role.MENTEE).build();
        User mentor = User.builder().id(2L).role(User.Role.MENTOR).build();

        Session recentSession = Session.builder()
                .id(20L).mentee(mentee).mentor(mentor)
                .status(Session.SessionStatus.COMPLETED)
                .scheduledAt(LocalDateTime.now().minusHours(12))   // within 24h
                .durationMinutes(30).build();

        when(sessionRepository.findAll()).thenReturn(List.of(recentSession));
        when(userRepository.count()).thenReturn(2L);
        when(userRepository.findAll()).thenReturn(List.of());

        EngagementMetricsDTO result = adminAnalyticsService.getUserEngagementMetrics();

        // Mentor + mentee both participated → 2 active users within 24h, 7d, 30d
        assertThat(result.getActiveUsersLast24h()).isEqualTo(2);
        assertThat(result.getActiveUsersLast7d()).isEqualTo(2);
        assertThat(result.getActiveUsersLast30d()).isEqualTo(2);
    }

    @Test
    void getUserEngagementMetrics_oldSession_notCountedIn24hOrWeek() {
        User mentee = User.builder().id(1L).role(User.Role.MENTEE).build();
        User mentor = User.builder().id(2L).role(User.Role.MENTOR).build();

        Session oldSession = Session.builder()
                .id(21L).mentee(mentee).mentor(mentor)
                .status(Session.SessionStatus.COMPLETED)
                .scheduledAt(LocalDateTime.now().minusDays(20))  // > 7d ago, within 30d
                .durationMinutes(45).build();

        when(sessionRepository.findAll()).thenReturn(List.of(oldSession));
        when(userRepository.count()).thenReturn(2L);
        when(userRepository.findAll()).thenReturn(List.of());

        EngagementMetricsDTO result = adminAnalyticsService.getUserEngagementMetrics();

        assertThat(result.getActiveUsersLast24h()).isEqualTo(0);
        assertThat(result.getActiveUsersLast7d()).isEqualTo(0);
        assertThat(result.getActiveUsersLast30d()).isEqualTo(2);
    }
}
