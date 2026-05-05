package com.sarthak.skillbuilder.dto;

import com.sarthak.skillbuilder.entity.Feedback;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FeedbackDTO {
    private Long id;
    private Long userId;
    private String userFullName;
    private String userRole;
    private Feedback.Category category;
    private String title;
    private String description;
    private Feedback.FeedbackStatus status;
    private int upvoteCount;
    private String adminNote;
    private LocalDateTime createdAt;
}
