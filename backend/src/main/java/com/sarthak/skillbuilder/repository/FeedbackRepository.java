package com.sarthak.skillbuilder.repository;

import com.sarthak.skillbuilder.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findAllByOrderByUpvoteCountDescCreatedAtDesc();
    List<Feedback> findByStatusOrderByUpvoteCountDescCreatedAtDesc(Feedback.FeedbackStatus status);
    List<Feedback> findByUserId(Long userId);

    void deleteByUserId(Long userId);
}
