package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.MentorProfileDTO;
import com.sarthak.skillbuilder.entity.*;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.MentorProfileRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MentorServiceTest {

    @Mock MentorProfileRepository mentorProfileRepository;
    @Mock UserRepository          userRepository;

    @InjectMocks MentorService mentorService;

    private User mentorUser;
    private MentorProfile mentorProfile;

    @BeforeEach
    void setUp() {
        mentorUser = User.builder().id(2L).fullName("Bob").email("bob@t.com")
                .role(User.Role.MENTOR).active(true).build();
        mentorProfile = MentorProfile.builder().id(1L).user(mentorUser)
                .headline("Senior Dev").averageRating(4.5).totalSessions(10).totalReviews(5)
                .skills(Collections.emptyList())
                .workExperiences(Collections.emptyList())
                .availabilities(Collections.emptyList())
                .industries(Collections.emptyList())
                .build();
    }

    // ── getAllMentors ────────────────────────────────────────────────────────
    @Test
    void getAllMentors_returnsAllMappedProfiles() {
        when(mentorProfileRepository.findAll()).thenReturn(List.of(mentorProfile));
        List<MentorProfileDTO> result = mentorService.getAllMentors();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getFullName()).isEqualTo("Bob");
    }

    // ── getMentorById ────────────────────────────────────────────────────────
    @Test
    void getMentorById_existingId_returnsDTO() {
        when(mentorProfileRepository.findById(1L)).thenReturn(Optional.of(mentorProfile));
        MentorProfileDTO result = mentorService.getMentorById(1L);
        assertThat(result.getHeadline()).isEqualTo("Senior Dev");
    }

    @Test
    void getMentorById_unknownId_throwsNotFound() {
        when(mentorProfileRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> mentorService.getMentorById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getMentorByUserId ────────────────────────────────────────────────────
    @Test
    void getMentorByUserId_existingUserId_returnsDTO() {
        when(mentorProfileRepository.findByUserId(2L)).thenReturn(Optional.of(mentorProfile));
        MentorProfileDTO result = mentorService.getMentorByUserId(2L);
        assertThat(result.getUserId()).isEqualTo(2L);
    }

    @Test
    void getMentorByUserId_unknownUserId_throwsNotFound() {
        when(mentorProfileRepository.findByUserId(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> mentorService.getMentorByUserId(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── searchBySkill ────────────────────────────────────────────────────────
    @Test
    void searchBySkill_returnsMatchingProfiles() {
        when(mentorProfileRepository.findBySkill("Java")).thenReturn(List.of(mentorProfile));
        List<MentorProfileDTO> result = mentorService.searchBySkill("Java");
        assertThat(result).hasSize(1);
    }

    @Test
    void searchBySkill_noMatch_returnsEmptyList() {
        when(mentorProfileRepository.findBySkill("COBOL")).thenReturn(Collections.emptyList());
        List<MentorProfileDTO> result = mentorService.searchBySkill("COBOL");
        assertThat(result).isEmpty();
    }

    // ── createOrUpdateProfile ────────────────────────────────────────────────
    @Test
    void createOrUpdateProfile_nonMentorUser_throwsBadRequest() {
        User menteeUser = User.builder().id(3L).role(User.Role.MENTEE).active(true).fullName("X").email("x@t.com").build();
        when(userRepository.findById(3L)).thenReturn(Optional.of(menteeUser));

        MentorProfileDTO dto = MentorProfileDTO.builder().build();
        assertThatThrownBy(() -> mentorService.createOrUpdateProfile(3L, dto))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Only mentors");
    }

    // ── getTopRated ──────────────────────────────────────────────────────────
    @Test
    void getTopRated_returnsTop10() {
        when(mentorProfileRepository.findTopRated()).thenReturn(List.of(mentorProfile));
        List<MentorProfileDTO> result = mentorService.getTopRated();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getAverageRating()).isEqualTo(4.5);
    }
}
