package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.ReviewDTO;
import com.sarthak.skillbuilder.dto.ReviewRequestDTO;
import com.sarthak.skillbuilder.entity.*;
import com.sarthak.skillbuilder.exception.*;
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
class ReviewServiceTest {

    @Mock ReviewRepository         reviewRepository;
    @Mock SessionRepository        sessionRepository;
    @Mock UserRepository           userRepository;
    @Mock MentorProfileRepository  mentorProfileRepository;

    @InjectMocks ReviewService reviewService;

    private User mentee;
    private User mentor;
    private Session session;

    @BeforeEach
    void setUp() {
        mentee = User.builder().id(1L).fullName("Alice").email("alice@t.com").role(User.Role.MENTEE).active(true).build();
        mentor = User.builder().id(2L).fullName("Bob").email("bob@t.com").role(User.Role.MENTOR).active(true).build();
        session = Session.builder().id(10L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().minusDays(1))
                .status(Session.SessionStatus.COMPLETED).build();
    }

    // ── submitReview ─────────────────────────────────────────────────────────
    @Test
    void submitReview_validRequest_savesAndReturnsDTO() {
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(reviewRepository.findBySessionId(10L)).thenReturn(Optional.empty());
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.getAverageRatingForMentor(mentor)).thenReturn(4.0);
        when(reviewRepository.countReviewsForMentor(mentor)).thenReturn(1L);
        when(mentorProfileRepository.findByUserId(2L)).thenReturn(Optional.empty());

        ReviewRequestDTO req = ReviewRequestDTO.builder()
                .sessionId(10L).knowledgeRating(5).communicationRating(4).helpfulnessRating(4)
                .comment("Great!").anonymous(false).build();

        ReviewDTO result = reviewService.submitReview(1L, req);

        assertThat(result.getRating()).isEqualTo(4); // avg(5,4,4) = 4.33 → rounds to 4
        assertThat(result.getKnowledgeRating()).isEqualTo(5);
        assertThat(result.getCommunicationRating()).isEqualTo(4);
        assertThat(result.getHelpfulnessRating()).isEqualTo(4);
    }

    @Test
    void submitReview_sessionNotCompleted_throwsBadRequest() {
        session.setStatus(Session.SessionStatus.PENDING);
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));

        ReviewRequestDTO req = ReviewRequestDTO.builder().sessionId(10L)
                .knowledgeRating(5).communicationRating(5).helpfulnessRating(5).build();
        assertThatThrownBy(() -> reviewService.submitReview(1L, req))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void submitReview_duplicate_throwsDuplicate() {
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));
        when(reviewRepository.findBySessionId(10L)).thenReturn(
            Optional.of(Review.builder().id(99L).build()));

        ReviewRequestDTO req = ReviewRequestDTO.builder().sessionId(10L)
                .knowledgeRating(4).communicationRating(4).helpfulnessRating(4).build();
        assertThatThrownBy(() -> reviewService.submitReview(1L, req))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void submitReview_wrongMentee_throwsUnauthorized() {
        User other = User.builder().id(99L).fullName("Eve").role(User.Role.MENTEE).active(true).build();
        session.setMentee(other);
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));

        ReviewRequestDTO req = ReviewRequestDTO.builder().sessionId(10L)
                .knowledgeRating(5).communicationRating(5).helpfulnessRating(5).build();
        assertThatThrownBy(() -> reviewService.submitReview(1L, req))
                .isInstanceOf(UnauthorizedException.class);
    }

    // ── getReviewsForMentor ──────────────────────────────────────────────────
    @Test
    void getReviewsForMentor_returnsListForMentor() {
        Review review = Review.builder().id(1L).mentor(mentor).mentee(mentee)
                .rating(4).knowledgeRating(4).communicationRating(4).helpfulnessRating(4)
                .anonymous(false).createdAt(LocalDateTime.now()).build();
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));
        when(reviewRepository.findByMentorOrderByCreatedAtDesc(mentor)).thenReturn(List.of(review));

        List<ReviewDTO> result = reviewService.getReviewsForMentor(2L);
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getMenteeName()).isEqualTo("Alice");
    }

    @Test
    void getReviewsForMentor_anonymousReview_hidesMenteeName() {
        Review review = Review.builder().id(1L).mentor(mentor).mentee(mentee)
                .rating(3).knowledgeRating(3).communicationRating(3).helpfulnessRating(3)
                .anonymous(true).createdAt(LocalDateTime.now()).build();
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));
        when(reviewRepository.findByMentorOrderByCreatedAtDesc(mentor)).thenReturn(List.of(review));

        List<ReviewDTO> result = reviewService.getReviewsForMentor(2L);
        assertThat(result.get(0).getMenteeName()).isEqualTo("Anonymous");
    }

    // ── addMentorResponse ─────────────────────────────────────────────────────
    @Test
    void addMentorResponse_withinWindow_updatesResponse() {
        Review review = Review.builder().id(5L).mentor(mentor).mentee(mentee)
                .rating(4).knowledgeRating(4).communicationRating(4).helpfulnessRating(4)
                .anonymous(false).createdAt(LocalDateTime.now().minusHours(1)).build();
        when(reviewRepository.findById(5L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(any())).thenReturn(review);

        ReviewDTO result = reviewService.addMentorResponse(2L, 5L, "Thank you!");
        assertThat(result.getMentorResponse()).isEqualTo("Thank you!");
        verify(reviewRepository).save(review);
    }

    @Test
    void addMentorResponse_expiredWindow_throwsBadRequest() {
        Review review = Review.builder().id(5L).mentor(mentor).mentee(mentee)
                .rating(4).knowledgeRating(4).communicationRating(4).helpfulnessRating(4)
                .anonymous(false).createdAt(LocalDateTime.now().minusHours(72)).build();
        when(reviewRepository.findById(5L)).thenReturn(Optional.of(review));

        assertThatThrownBy(() -> reviewService.addMentorResponse(2L, 5L, "Late response"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("expired");
    }
}
