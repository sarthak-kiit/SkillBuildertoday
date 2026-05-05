package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.FeedbackDTO;
import com.sarthak.skillbuilder.dto.FeedbackRequestDTO;
import com.sarthak.skillbuilder.entity.Feedback;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.FeedbackRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * US24 — User feedback / feature suggestion system.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;

    @Transactional
    public FeedbackDTO submitFeedback(Long userId, FeedbackRequestDTO request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        Feedback fb = Feedback.builder()
                .user(user)
                .category(request.getCategory())
                .title(request.getTitle())
                .description(request.getDescription())
                .build();
        feedbackRepository.save(fb);
        log.info("US24 — feedback submitted by user {} category={}", userId, request.getCategory());
        return toDTO(fb);
    }

    @Transactional(readOnly = true)
    public List<FeedbackDTO> getAllFeedback() {
        return feedbackRepository.findAllByOrderByUpvoteCountDescCreatedAtDesc()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackDTO> getImplementedFeedback() {
        return feedbackRepository.findByStatusOrderByUpvoteCountDescCreatedAtDesc(Feedback.FeedbackStatus.IMPLEMENTED)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackDTO> getMyFeedback(Long userId) {
        return feedbackRepository.findByUserId(userId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional
    public FeedbackDTO upvoteFeedback(Long feedbackId) {
        Feedback fb = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback", "id", feedbackId));
        fb.setUpvoteCount(fb.getUpvoteCount() + 1);
        fb.setUpdatedAt(LocalDateTime.now());
        return toDTO(feedbackRepository.save(fb));
    }

    @Transactional
    public FeedbackDTO updateStatus(Long feedbackId, Feedback.FeedbackStatus status, String adminNote) {
        Feedback fb = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback", "id", feedbackId));
        fb.setStatus(status);
        if (adminNote != null) fb.setAdminNote(adminNote);
        fb.setUpdatedAt(LocalDateTime.now());
        log.info("US24 — feedback {} status updated to {}", feedbackId, status);
        return toDTO(feedbackRepository.save(fb));
    }

    private FeedbackDTO toDTO(Feedback fb) {
        return FeedbackDTO.builder()
                .id(fb.getId())
                .userId(fb.getUser().getId())
                .userFullName(fb.getUser().getFullName())
                .userRole(fb.getUser().getRole().name())
                .category(fb.getCategory())
                .title(fb.getTitle())
                .description(fb.getDescription())
                .status(fb.getStatus())
                .upvoteCount(fb.getUpvoteCount())
                .adminNote(fb.getAdminNote())
                .createdAt(fb.getCreatedAt())
                .build();
    }
}
