package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.MentorProfileDTO;
import com.sarthak.skillbuilder.entity.FavoriteMentor;
import com.sarthak.skillbuilder.entity.User;
import com.sarthak.skillbuilder.exception.DuplicateResourceException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.repository.FavoriteMentorRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FavoriteServiceTest {

    @Mock FavoriteMentorRepository favoriteRepository;
    @Mock UserRepository           userRepository;
    @Mock MentorService            mentorService;

    @InjectMocks FavoriteService favoriteService;

    private User mentee;
    private User mentor;

    @BeforeEach
    void setUp() {
        mentee = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        mentor = User.builder().id(2L).fullName("Bob").email("bob@t.com")
                .role(User.Role.MENTOR).active(true).build();
    }

    // ── addFavorite ──────────────────────────────────────────────────────────
    @Test
    void addFavorite_valid_savesFavorite() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));
        when(favoriteRepository.existsByMenteeAndMentor(mentee, mentor)).thenReturn(false);

        favoriteService.addFavorite(1L, 2L);

        verify(favoriteRepository).save(argThat(f ->
                f.getMentee().equals(mentee) && f.getMentor().equals(mentor)));
    }

    @Test
    void addFavorite_unknownMentee_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> favoriteService.addFavorite(99L, 2L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void addFavorite_unknownMentor_throwsNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> favoriteService.addFavorite(1L, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void addFavorite_duplicate_throwsDuplicateResource() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));
        when(favoriteRepository.existsByMenteeAndMentor(mentee, mentor)).thenReturn(true);

        assertThatThrownBy(() -> favoriteService.addFavorite(1L, 2L))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("already in favorites");
    }

    // ── removeFavorite ───────────────────────────────────────────────────────
    @Test
    void removeFavorite_valid_callsDeleteByMenteeAndMentor() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));

        favoriteService.removeFavorite(1L, 2L);

        verify(favoriteRepository).deleteByMenteeAndMentor(mentee, mentor);
    }

    @Test
    void removeFavorite_unknownMentee_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> favoriteService.removeFavorite(99L, 2L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void removeFavorite_unknownMentor_throwsNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> favoriteService.removeFavorite(1L, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getFavoritesForMentee ────────────────────────────────────────────────
    @Test
    void getFavoritesForMentee_returnsMappedMentorProfiles() {
        FavoriteMentor fav = FavoriteMentor.builder().mentee(mentee).mentor(mentor).build();
        MentorProfileDTO dto = MentorProfileDTO.builder().userId(2L).fullName("Bob").build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(favoriteRepository.findByMentee(mentee)).thenReturn(List.of(fav));
        when(mentorService.getMentorByUserId(2L)).thenReturn(dto);

        List<MentorProfileDTO> result = favoriteService.getFavoritesForMentee(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getUserId()).isEqualTo(2L);
        assertThat(result.get(0).getFullName()).isEqualTo("Bob");
    }

    @Test
    void getFavoritesForMentee_noFavorites_returnsEmptyList() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(favoriteRepository.findByMentee(mentee)).thenReturn(List.of());

        List<MentorProfileDTO> result = favoriteService.getFavoritesForMentee(1L);

        assertThat(result).isEmpty();
    }

    @Test
    void getFavoritesForMentee_unknownMentee_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> favoriteService.getFavoritesForMentee(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
