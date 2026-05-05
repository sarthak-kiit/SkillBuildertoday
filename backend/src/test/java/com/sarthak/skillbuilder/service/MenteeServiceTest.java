package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.MenteeProfileDTO;
import com.sarthak.skillbuilder.entity.*;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.MenteeProfileRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MenteeServiceTest {

    @Mock MenteeProfileRepository menteeProfileRepository;
    @Mock UserRepository          userRepository;

    @InjectMocks MenteeService menteeService;

    private User menteeUser;
    private MenteeProfile menteeProfile;

    @BeforeEach
    void setUp() {
        menteeUser = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        menteeProfile = MenteeProfile.builder().id(1L).user(menteeUser)
                .careerObjectives("Become a backend dev")
                .interests(new ArrayList<>())
                .desiredSkills(new ArrayList<>())
                .careerGoals(new ArrayList<>())
                .build();
    }

    // ── getMenteeByUserId ────────────────────────────────────────────────────
    @Test
    void getMenteeByUserId_existingUser_returnsDTO() {
        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.of(menteeProfile));
        MenteeProfileDTO result = menteeService.getMenteeByUserId(1L);
        assertThat(result.getFullName()).isEqualTo("Alice");
        assertThat(result.getCareerObjectives()).isEqualTo("Become a backend dev");
    }

    @Test
    void getMenteeByUserId_unknownUser_throwsNotFound() {
        when(menteeProfileRepository.findByUserId(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> menteeService.getMenteeByUserId(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── createOrUpdateProfile ────────────────────────────────────────────────
    @Test
    void createOrUpdateProfile_mentorUser_throwsBadRequest() {
        User mentorUser = User.builder().id(3L).role(User.Role.MENTOR).active(true)
                .fullName("Bob").email("bob@t.com").build();
        when(userRepository.findById(3L)).thenReturn(Optional.of(mentorUser));

        MenteeProfileDTO dto = new MenteeProfileDTO();
        assertThatThrownBy(() -> menteeService.createOrUpdateProfile(3L, dto))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Only mentees");
    }

    @Test
    void createOrUpdateProfile_validMentee_savesProfile() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(menteeUser));
        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.of(menteeProfile));
        when(menteeProfileRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        MenteeProfileDTO dto = new MenteeProfileDTO();
        dto.setCareerObjectives("Become a CTO");
        dto.setInterests(List.of("Technology", "AI"));
        dto.setDesiredSkills(List.of("Java", "Spring Boot"));
        dto.setCareerGoals(List.of("Get a senior role"));

        MenteeProfileDTO result = menteeService.createOrUpdateProfile(1L, dto);

        assertThat(result.getCareerObjectives()).isEqualTo("Become a CTO");
        verify(menteeProfileRepository).save(any());
    }

    @Test
    void createOrUpdateProfile_unknownUser_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> menteeService.createOrUpdateProfile(99L, new MenteeProfileDTO()))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
