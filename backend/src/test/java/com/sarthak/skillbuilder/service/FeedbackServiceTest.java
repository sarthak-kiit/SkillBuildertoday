package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.FeedbackDTO;
import com.sarthak.skillbuilder.dto.FeedbackRequestDTO;
import com.sarthak.skillbuilder.entity.Feedback;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.FeedbackRepository;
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
class FeedbackServiceTest {

    @Mock FeedbackRepository feedbackRepository;
    @Mock UserRepository     userRepository;

    @InjectMocks FeedbackService feedbackService;

    private User user;
    private Feedback feedback;

    @BeforeEach
    void setUp() {
        user = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        feedback = Feedback.builder().id(10L).user(user).category(Feedback.Category.FEATURE)
                .title("Dark mode").description("Please add dark mode")
                .status(Feedback.FeedbackStatus.PENDING).upvoteCount(3)
                .createdAt(LocalDateTime.now()).build();
    }

    // ── submitFeedback ───────────────────────────────────────────────────────
    @Test
    void submitFeedback_validRequest_returnsSavedDTO() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> {
            Feedback f = inv.getArgument(0);
            f = Feedback.builder().id(1L).user(f.getUser()).category(f.getCategory())
                    .title(f.getTitle()).description(f.getDescription())
                    .status(Feedback.FeedbackStatus.PENDING).upvoteCount(0)
                    .createdAt(LocalDateTime.now()).build();
            return f;
        });

        FeedbackRequestDTO req = FeedbackRequestDTO.builder()
                .category(Feedback.Category.FEATURE).title("Add search").description("Better search").build();
        FeedbackDTO result = feedbackService.submitFeedback(1L, req);

        assertThat(result.getTitle()).isEqualTo("Add search");
        assertThat(result.getStatus()).isEqualTo(Feedback.FeedbackStatus.PENDING);
        assertThat(result.getUpvoteCount()).isEqualTo(0);
    }

    @Test
    void submitFeedback_unknownUser_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        FeedbackRequestDTO req = FeedbackRequestDTO.builder()
                .category(Feedback.Category.BUG).title("Crash").build();
        assertThatThrownBy(() -> feedbackService.submitFeedback(99L, req))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getAllFeedback ────────────────────────────────────────────────────────
    @Test
    void getAllFeedback_returnsSortedList() {
        when(feedbackRepository.findAllByOrderByUpvoteCountDescCreatedAtDesc())
                .thenReturn(List.of(feedback));
        List<FeedbackDTO> result = feedbackService.getAllFeedback();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getTitle()).isEqualTo("Dark mode");
    }

    // ── getImplementedFeedback ───────────────────────────────────────────────
    @Test
    void getImplementedFeedback_filtersImplemented() {
        feedback.setStatus(Feedback.FeedbackStatus.IMPLEMENTED);
        when(feedbackRepository.findByStatusOrderByUpvoteCountDescCreatedAtDesc(Feedback.FeedbackStatus.IMPLEMENTED))
                .thenReturn(List.of(feedback));
        List<FeedbackDTO> result = feedbackService.getImplementedFeedback();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getStatus()).isEqualTo(Feedback.FeedbackStatus.IMPLEMENTED);
    }

    // ── upvoteFeedback ───────────────────────────────────────────────────────
    @Test
    void upvoteFeedback_incrementsCount() {
        when(feedbackRepository.findById(10L)).thenReturn(Optional.of(feedback));
        when(feedbackRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        FeedbackDTO result = feedbackService.upvoteFeedback(10L);
        assertThat(result.getUpvoteCount()).isEqualTo(4);
    }

    @Test
    void upvoteFeedback_unknownId_throwsNotFound() {
        when(feedbackRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> feedbackService.upvoteFeedback(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── updateStatus ─────────────────────────────────────────────────────────
    @Test
    void updateStatus_updatesStatusAndAdminNote() {
        when(feedbackRepository.findById(10L)).thenReturn(Optional.of(feedback));
        when(feedbackRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        FeedbackDTO result = feedbackService.updateStatus(10L,
                Feedback.FeedbackStatus.UNDER_REVIEW, "Will look into this");
        assertThat(result.getStatus()).isEqualTo(Feedback.FeedbackStatus.UNDER_REVIEW);
        assertThat(result.getAdminNote()).isEqualTo("Will look into this");
    }

    // ── getMyFeedback ─────────────────────────────────────────────────────────
    @Test
    void getMyFeedback_returnsUserFeedback() {
        when(feedbackRepository.findByUserId(1L)).thenReturn(List.of(feedback));
        List<FeedbackDTO> result = feedbackService.getMyFeedback(1L);
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getUserId()).isEqualTo(1L);
    }
}
