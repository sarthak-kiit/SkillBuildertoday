package com.sarthak.skillbuilder.controller;

import com.sarthak.skillbuilder.dto.FeedbackDTO;
import com.sarthak.skillbuilder.dto.FeedbackRequestDTO;
import com.sarthak.skillbuilder.entity.Feedback;
import com.sarthak.skillbuilder.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * US24 — Feedback / feature-suggestion endpoints.
 *
 * POST   /feedback?userId=           → submit feedback
 * GET    /feedback                   → all feedback (sorted by upvotes)
 * GET    /feedback/implemented        → implemented suggestions (release notes)
 * GET    /feedback/my?userId=         → user's own submissions
 * PUT    /feedback/{id}/upvote        → upvote a suggestion
 * PUT    /feedback/{id}/status (admin) → update status + admin note
 */
@RestController
@RequestMapping("/feedback")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping
    public ResponseEntity<FeedbackDTO> submitFeedback(
            @RequestParam Long userId,
            @Valid @RequestBody FeedbackRequestDTO request) {
        return ResponseEntity.ok(feedbackService.submitFeedback(userId, request));
    }

    @GetMapping
    public ResponseEntity<List<FeedbackDTO>> getAllFeedback() {
        return ResponseEntity.ok(feedbackService.getAllFeedback());
    }

    @GetMapping("/implemented")
    public ResponseEntity<List<FeedbackDTO>> getImplemented() {
        return ResponseEntity.ok(feedbackService.getImplementedFeedback());
    }

    @GetMapping("/my")
    public ResponseEntity<List<FeedbackDTO>> getMyFeedback(@RequestParam Long userId) {
        return ResponseEntity.ok(feedbackService.getMyFeedback(userId));
    }

    @PutMapping("/{id}/upvote")
    public ResponseEntity<FeedbackDTO> upvote(@PathVariable Long id) {
        return ResponseEntity.ok(feedbackService.upvoteFeedback(id));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<FeedbackDTO> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        Feedback.FeedbackStatus status = Feedback.FeedbackStatus.valueOf(body.get("status"));
        String adminNote = body.get("adminNote");
        return ResponseEntity.ok(feedbackService.updateStatus(id, status, adminNote));
    }
}
