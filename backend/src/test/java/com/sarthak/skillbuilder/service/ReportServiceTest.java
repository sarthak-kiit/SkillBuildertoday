package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.ReportDTO;
import com.sarthak.skillbuilder.dto.ReportRequestDTO;
import com.sarthak.skillbuilder.entity.Report;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.DuplicateResourceException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.exception.UnauthorizedException;
import com.sarthak.skillbuilder.repository.ReportRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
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
class ReportServiceTest {

    @Mock ReportRepository reportRepository;
    @Mock UserRepository   userRepository;

    @InjectMocks ReportService reportService;

    private User reporter;
    private User reported;
    private User admin;
    private Report report;

    @BeforeEach
    void setUp() {
        reporter = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        reported = User.builder().id(2L).fullName("Bob").email("bob@t.com")
                .role(User.Role.MENTOR).active(true).build();
        admin = User.builder().id(3L).fullName("Admin").email("admin@t.com")
                .role(User.Role.ADMIN).active(true).build();
        report = Report.builder().id(10L).reporter(reporter).reportedUser(reported)
                .category(Report.ViolationCategory.SPAM)
                .description("Sending repeated spam messages")
                .status(Report.ReportStatus.PENDING).build();
    }

    // ── submitReport ─────────────────────────────────────────────────────────
    @Test
    void submitReport_valid_returnsSavedDTO() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(userRepository.findById(2L)).thenReturn(Optional.of(reported));
        when(reportRepository.existsByReporterAndReportedUser(reporter, reported)).thenReturn(false);
        when(reportRepository.save(any(Report.class))).thenReturn(report);

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(2L).category("SPAM")
                .description("Sending repeated spam messages").build();
        ReportDTO result = reportService.submitReport(1L, req);

        assertThat(result.getId()).isEqualTo(10L);
        assertThat(result.getCategory()).isEqualTo("SPAM");
        assertThat(result.getStatus()).isEqualTo("PENDING");
        assertThat(result.getReporterName()).isEqualTo("Alice");
        assertThat(result.getReportedUserName()).isEqualTo("Bob");
        verify(reportRepository).save(any(Report.class));
    }

    @Test
    void submitReport_selfReport_throwsBadRequest() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(1L).category("SPAM")
                .description("Self report attempt here").build();
        assertThatThrownBy(() -> reportService.submitReport(1L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("cannot report yourself");
    }

    @Test
    void submitReport_duplicate_throwsDuplicateResource() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(userRepository.findById(2L)).thenReturn(Optional.of(reported));
        when(reportRepository.existsByReporterAndReportedUser(reporter, reported)).thenReturn(true);

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(2L).category("SPAM")
                .description("Duplicate report attempt here").build();
        assertThatThrownBy(() -> reportService.submitReport(1L, req))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void submitReport_invalidCategory_throwsBadRequest() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(userRepository.findById(2L)).thenReturn(Optional.of(reported));
        when(reportRepository.existsByReporterAndReportedUser(any(), any())).thenReturn(false);

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(2L).category("INVALID_CATEGORY")
                .description("Some valid description text").build();
        assertThatThrownBy(() -> reportService.submitReport(1L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("valid category");
    }

    @Test
    void submitReport_unknownReporter_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(2L).category("SPAM")
                .description("Report text here").build();
        assertThatThrownBy(() -> reportService.submitReport(99L, req))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void submitReport_unknownReportedUser_throwsNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        ReportRequestDTO req = ReportRequestDTO.builder()
                .reportedUserId(99L).category("SPAM")
                .description("Report text here").build();
        assertThatThrownBy(() -> reportService.submitReport(1L, req))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getMyReports ─────────────────────────────────────────────────────────
    @Test
    void getMyReports_returnsReportsForReporter() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(reportRepository.findByReporterOrderByCreatedAtDesc(reporter)).thenReturn(List.of(report));

        List<ReportDTO> result = reportService.getMyReports(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getId()).isEqualTo(10L);
        assertThat(result.get(0).getReporterName()).isEqualTo("Alice");
    }

    @Test
    void getMyReports_noReports_returnsEmptyList() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));
        when(reportRepository.findByReporterOrderByCreatedAtDesc(reporter)).thenReturn(List.of());

        assertThat(reportService.getMyReports(1L)).isEmpty();
    }

    @Test
    void getMyReports_unknownReporter_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> reportService.getMyReports(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getAllReports ─────────────────────────────────────────────────────────
    @Test
    void getAllReports_returnsAllReports() {
        when(reportRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(report));
        List<ReportDTO> result = reportService.getAllReports();
        assertThat(result).hasSize(1);
    }

    @Test
    void getAllReports_empty_returnsEmptyList() {
        when(reportRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        assertThat(reportService.getAllReports()).isEmpty();
    }

    // ── getReportsByStatus ───────────────────────────────────────────────────
    @Test
    void getReportsByStatus_pending_filtersCorrectly() {
        when(reportRepository.findByStatusOrderByCreatedAtDesc(Report.ReportStatus.PENDING))
                .thenReturn(List.of(report));
        List<ReportDTO> result = reportService.getReportsByStatus("PENDING");
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getStatus()).isEqualTo("PENDING");
    }

    @Test
    void getReportsByStatus_resolved_filtersCorrectly() {
        Report resolved = Report.builder().id(11L).reporter(reporter).reportedUser(reported)
                .category(Report.ViolationCategory.HARASSMENT)
                .description("Was harassing me in session")
                .status(Report.ReportStatus.RESOLVED).build();
        when(reportRepository.findByStatusOrderByCreatedAtDesc(Report.ReportStatus.RESOLVED))
                .thenReturn(List.of(resolved));

        List<ReportDTO> result = reportService.getReportsByStatus("RESOLVED");
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getStatus()).isEqualTo("RESOLVED");
    }

    @Test
    void getReportsByStatus_invalidStatus_throwsBadRequest() {
        assertThatThrownBy(() -> reportService.getReportsByStatus("NOT_A_STATUS"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("valid status");
    }

    // ── resolveReport ─────────────────────────────────────────────────────────
    @Test
    void resolveReport_adminRole_updatesStatusAndNote() {
        when(userRepository.findById(3L)).thenReturn(Optional.of(admin));
        when(reportRepository.findById(10L)).thenReturn(Optional.of(report));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));

        ReportDTO result = reportService.resolveReport(10L, 3L, "RESOLVED", "Handled appropriately");

        assertThat(result.getStatus()).isEqualTo("RESOLVED");
        assertThat(result.getAdminNote()).isEqualTo("Handled appropriately");
        verify(reportRepository).save(report);
    }

    @Test
    void resolveReport_dismissedStatus_setsDismissed() {
        when(userRepository.findById(3L)).thenReturn(Optional.of(admin));
        when(reportRepository.findById(10L)).thenReturn(Optional.of(report));
        when(reportRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ReportDTO result = reportService.resolveReport(10L, 3L, "DISMISSED", null);

        assertThat(result.getStatus()).isEqualTo("DISMISSED");
    }

    @Test
    void resolveReport_nonAdmin_throwsUnauthorized() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(reporter));

        assertThatThrownBy(() -> reportService.resolveReport(10L, 1L, "RESOLVED", null))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Only admins");
    }

    @Test
    void resolveReport_invalidStatus_throwsBadRequest() {
        when(userRepository.findById(3L)).thenReturn(Optional.of(admin));
        when(reportRepository.findById(10L)).thenReturn(Optional.of(report));

        assertThatThrownBy(() -> reportService.resolveReport(10L, 3L, "INVALID", null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("valid status");
    }

    @Test
    void resolveReport_unknownReport_throwsNotFound() {
        when(userRepository.findById(3L)).thenReturn(Optional.of(admin));
        when(reportRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reportService.resolveReport(99L, 3L, "RESOLVED", null))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
