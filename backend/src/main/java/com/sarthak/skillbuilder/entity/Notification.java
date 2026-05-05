package com.sarthak.skillbuilder.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String type;  // SESSION_BOOKED, SESSION_CONFIRMED, SESSION_REJECTED, SESSION_CANCELLED, SESSION_RESCHEDULED, REVIEW_RECEIVED, REVIEW_RESPONSE

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private boolean read = false;

    private Long relatedEntityId;  // sessionId or reviewId

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
