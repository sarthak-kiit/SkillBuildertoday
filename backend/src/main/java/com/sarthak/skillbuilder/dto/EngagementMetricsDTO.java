package com.sarthak.skillbuilder.dto;

import lombok.*;

/**
 * US22 — Admin engagement metrics response DTO.
 */
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class EngagementMetricsDTO {
    private long totalUsers;
    private long activeUsersLast24h;
    private long activeUsersLast7d;
    private long activeUsersLast30d;
    private long totalSessions;
    private long completedSessions;
    private long cancelledSessions;
    private double sessionCompletionRate;   // completed / (completed + cancelled) * 100
    private double avgSessionDurationMinutes;
    private long newUsersLast7d;
    private long newUsersLast30d;
}
