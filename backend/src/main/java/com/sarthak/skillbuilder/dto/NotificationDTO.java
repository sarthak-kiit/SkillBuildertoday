package com.sarthak.skillbuilder.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDTO {
    private Long id;
    private String type;
    private String message;
    private boolean read;
    private Long relatedEntityId;
    private LocalDateTime createdAt;
}
