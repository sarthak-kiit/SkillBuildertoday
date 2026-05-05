package com.sarthak.skillbuilder.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReviewRequestDTO {
    @NotNull private Long sessionId;
    @Min(1) @Max(5) private Integer rating;
    @Min(1) @Max(5) private Integer knowledgeRating;
    @Min(1) @Max(5) private Integer communicationRating;
    @Min(1) @Max(5) private Integer helpfulnessRating;
    private String comment;
    private boolean anonymous;
}