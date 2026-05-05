package com.sarthak.skillbuilder.dto;

import com.sarthak.skillbuilder.entity.Feedback;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FeedbackRequestDTO {
    @NotNull private Feedback.Category category;
    @NotBlank @Size(max = 200) private String title;
    @Size(max = 2000) private String description;
}
