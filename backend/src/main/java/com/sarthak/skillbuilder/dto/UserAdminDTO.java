package com.sarthak.skillbuilder.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class UserAdminDTO {
    private Long id;
    private String fullName;
    private String email;
    private String role;
    private boolean active;
    private boolean emailVerified;
    private LocalDateTime createdAt;
}
