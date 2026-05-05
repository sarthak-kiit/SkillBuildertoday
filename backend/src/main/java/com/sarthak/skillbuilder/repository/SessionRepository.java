package com.sarthak.skillbuilder.repository;

import com.sarthak.skillbuilder.entity.Session;
import com.sarthak.skillbuilder.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<Session, Long> {

    List<Session> findByMentorOrderByScheduledAtDesc(User mentor);

    List<Session> findByMenteeOrderByScheduledAtDesc(User mentee);

    void deleteByMentorOrMentee(User mentor, User mentee);

    // Eagerly fetch mentor + mentee to avoid Hibernate 6 lazy-proxy
    // "Illegal pop() with non-matching JdbcValuesSourceProcessingState" error
    @Query("SELECT s FROM Session s JOIN FETCH s.mentor JOIN FETCH s.mentee " +
           "WHERE s.id = :id")
    Optional<Session> findByIdWithUsers(@Param("id") Long id);

    @Query("SELECT s FROM Session s JOIN FETCH s.mentor JOIN FETCH s.mentee " +
           "WHERE s.mentor.id = :userId OR s.mentee.id = :userId " +
           "ORDER BY s.scheduledAt DESC")
    List<Session> findAllForUser(@Param("userId") Long userId);

    @Query("SELECT COUNT(s) FROM Session s WHERE s.mentor = :mentor " +
           "AND s.status = 'COMPLETED'")
    Long countCompletedByMentor(@Param("mentor") User mentor);
}