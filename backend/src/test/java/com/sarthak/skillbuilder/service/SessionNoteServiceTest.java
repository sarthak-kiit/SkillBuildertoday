package com.sarthak.skillbuilder.service;

import com.sarthak.skillbuilder.dto.SessionNoteDTO;
import com.sarthak.skillbuilder.dto.SessionNoteRequestDTO;
import com.sarthak.skillbuilder.entity.*;
import com.sarthak.skillbuilder.exception.BadRequestException;
import com.sarthak.skillbuilder.exception.ResourceNotFoundException;
import com.sarthak.skillbuilder.exception.UnauthorizedException;
import com.sarthak.skillbuilder.repository.MenteeProfileRepository;
import com.sarthak.skillbuilder.repository.SessionNoteRepository;
import com.sarthak.skillbuilder.repository.SessionRepository;
import com.sarthak.skillbuilder.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SessionNoteServiceTest {

    @Mock SessionNoteRepository   sessionNoteRepository;
    @Mock SessionRepository       sessionRepository;
    @Mock UserRepository          userRepository;
    @Mock MenteeProfileRepository menteeProfileRepository;

    @InjectMocks SessionNoteService sessionNoteService;

    private User mentee;
    private User mentor;
    private Session session;

    @BeforeEach
    void setUp() {
        mentee = User.builder().id(1L).fullName("Alice").email("alice@t.com")
                .role(User.Role.MENTEE).active(true).build();
        mentor = User.builder().id(2L).fullName("Bob").email("bob@t.com")
                .role(User.Role.MENTOR).active(true).build();
        session = Session.builder().id(10L).mentee(mentee).mentor(mentor)
                .scheduledAt(LocalDateTime.now().minusDays(1)).durationMinutes(60)
                .status(Session.SessionStatus.COMPLETED).build();
    }

    // ── saveNote ─────────────────────────────────────────────────────────────
    @Test
    void saveNote_newNote_savesAndReturnsDTO() {
        SessionNote saved = SessionNote.builder().id(5L).session(session).mentee(mentee)
                .notes("Great session").skillsTags("Java,Spring").build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));
        when(sessionNoteRepository.findBySessionIdAndMenteeId(10L, 1L)).thenReturn(Optional.empty());
        when(sessionNoteRepository.save(any(SessionNote.class))).thenReturn(saved);

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder()
                .sessionId(10L).notes("Great session").skillsTags(List.of("Java", "Spring")).build();
        SessionNoteDTO result = sessionNoteService.saveNote(1L, req);

        assertThat(result.getNotes()).isEqualTo("Great session");
        assertThat(result.getSkillsTags()).containsExactlyInAnyOrder("Java", "Spring");
        assertThat(result.getMentorName()).isEqualTo("Bob");
        verify(sessionNoteRepository).save(any(SessionNote.class));
    }

    @Test
    void saveNote_emptySkillsTags_storesNullTagString() {
        SessionNote saved = SessionNote.builder().id(5L).session(session).mentee(mentee)
                .notes("Just notes").skillsTags(null).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));
        when(sessionNoteRepository.findBySessionIdAndMenteeId(10L, 1L)).thenReturn(Optional.empty());
        when(sessionNoteRepository.save(any())).thenReturn(saved);

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder()
                .sessionId(10L).notes("Just notes").skillsTags(List.of()).build();
        SessionNoteDTO result = sessionNoteService.saveNote(1L, req);

        assertThat(result.getSkillsTags()).isEmpty();
    }

    @Test
    void saveNote_existingNote_updatesInPlaceRatherThanCreatingNew() {
        SessionNote existing = SessionNote.builder().id(5L).session(session).mentee(mentee)
                .notes("old note").skillsTags("Java").build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));
        when(sessionNoteRepository.findBySessionIdAndMenteeId(10L, 1L)).thenReturn(Optional.of(existing));
        when(sessionNoteRepository.save(any())).thenReturn(existing);

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder()
                .sessionId(10L).notes("updated note").skillsTags(List.of("Java", "Docker")).build();
        sessionNoteService.saveNote(1L, req);

        assertThat(existing.getNotes()).isEqualTo("updated note");
        verify(sessionNoteRepository).save(existing); // same object, not a new one
    }

    @Test
    void saveNote_nonMentee_throwsBadRequest() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(mentor));

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder().sessionId(10L).notes("note").build();
        assertThatThrownBy(() -> sessionNoteService.saveNote(2L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Only mentees");
    }

    @Test
    void saveNote_wrongSessionMentee_throwsUnauthorized() {
        User other = User.builder().id(99L).fullName("Eve").email("e@t.com")
                .role(User.Role.MENTEE).active(true).build();
        session.setMentee(other);

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder().sessionId(10L).notes("note").build();
        assertThatThrownBy(() -> sessionNoteService.saveNote(1L, req))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void saveNote_sessionNotCompleted_throwsBadRequest() {
        session.setStatus(Session.SessionStatus.CONFIRMED);

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionRepository.findById(10L)).thenReturn(Optional.of(session));

        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder().sessionId(10L).notes("note").build();
        assertThatThrownBy(() -> sessionNoteService.saveNote(1L, req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("completed sessions");
    }

    @Test
    void saveNote_unknownMentee_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        SessionNoteRequestDTO req = SessionNoteRequestDTO.builder().sessionId(10L).build();
        assertThatThrownBy(() -> sessionNoteService.saveNote(99L, req))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getProgressForMentee ─────────────────────────────────────────────────
    @Test
    void getProgressForMentee_returnsMappedList() {
        SessionNote note = SessionNote.builder().id(1L).session(session).mentee(mentee)
                .notes("Progress note").skillsTags("Spring Boot,Docker").build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionNoteRepository.findByMenteeOrderBySessionScheduledAtDesc(mentee))
                .thenReturn(List.of(note));

        List<SessionNoteDTO> result = sessionNoteService.getProgressForMentee(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getNotes()).isEqualTo("Progress note");
        assertThat(result.get(0).getSkillsTags()).containsExactlyInAnyOrder("Spring Boot", "Docker");
        assertThat(result.get(0).getMentorName()).isEqualTo("Bob");
    }

    @Test
    void getProgressForMentee_noNotes_returnsEmptyList() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(mentee));
        when(sessionNoteRepository.findByMenteeOrderBySessionScheduledAtDesc(mentee))
                .thenReturn(List.of());

        assertThat(sessionNoteService.getProgressForMentee(1L)).isEmpty();
    }

    @Test
    void getProgressForMentee_unknownUser_throwsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> sessionNoteService.getProgressForMentee(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ── getNoteForSession ────────────────────────────────────────────────────
    @Test
    void getNoteForSession_existingNote_returnsPresentOptional() {
        SessionNote note = SessionNote.builder().id(1L).session(session).mentee(mentee)
                .notes("Detailed notes here").skillsTags(null).build();
        when(sessionNoteRepository.findBySessionIdAndMenteeId(10L, 1L))
                .thenReturn(Optional.of(note));

        Optional<SessionNoteDTO> result = sessionNoteService.getNoteForSession(10L, 1L);

        assertThat(result).isPresent();
        assertThat(result.get().getNotes()).isEqualTo("Detailed notes here");
        assertThat(result.get().getSkillsTags()).isEmpty();
    }

    @Test
    void getNoteForSession_noNote_returnsEmptyOptional() {
        when(sessionNoteRepository.findBySessionIdAndMenteeId(10L, 1L))
                .thenReturn(Optional.empty());

        assertThat(sessionNoteService.getNoteForSession(10L, 1L)).isEmpty();
    }

    // ── getNextSkillSuggestions ───────────────────────────────────────────────
    @Test
    void getNextSkillSuggestions_returnsDesiredSkillsNotYetTagged() {
        MenteeDesiredSkill java   = MenteeDesiredSkill.builder().skillName("Java").build();
        MenteeDesiredSkill docker = MenteeDesiredSkill.builder().skillName("Docker").build();
        MenteeProfile profile = MenteeProfile.builder().id(1L).user(mentee)
                .desiredSkills(List.of(java, docker))
                .interests(new ArrayList<>())
                .build();

        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.of(profile));
        // "java" was already tagged (case-insensitive match); Docker was not
        when(sessionNoteRepository.findAllSkillsTagsByMenteeId(1L)).thenReturn(List.of("java,Spring"));

        List<String> suggestions = sessionNoteService.getNextSkillSuggestions(1L);

        assertThat(suggestions).containsExactly("Docker");
    }

    @Test
    void getNextSkillSuggestions_allAlreadyTagged_returnsEmpty() {
        MenteeDesiredSkill java = MenteeDesiredSkill.builder().skillName("Java").build();
        MenteeProfile profile = MenteeProfile.builder().id(1L).user(mentee)
                .desiredSkills(List.of(java))
                .interests(new ArrayList<>())
                .build();

        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.of(profile));
        when(sessionNoteRepository.findAllSkillsTagsByMenteeId(1L)).thenReturn(List.of("Java"));

        assertThat(sessionNoteService.getNextSkillSuggestions(1L)).isEmpty();
    }

    @Test
    void getNextSkillSuggestions_noProfile_returnsEmpty() {
        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(sessionNoteRepository.findAllSkillsTagsByMenteeId(1L)).thenReturn(List.of());

        assertThat(sessionNoteService.getNextSkillSuggestions(1L)).isEmpty();
    }

    @Test
    void getNextSkillSuggestions_noSessionsTagged_returnsAllDesiredSkills() {
        MenteeDesiredSkill k8s  = MenteeDesiredSkill.builder().skillName("Kubernetes").build();
        MenteeDesiredSkill tf   = MenteeDesiredSkill.builder().skillName("Terraform").build();
        MenteeProfile profile = MenteeProfile.builder().id(1L).user(mentee)
                .desiredSkills(List.of(k8s, tf))
                .interests(new ArrayList<>())
                .build();

        when(menteeProfileRepository.findByUserId(1L)).thenReturn(Optional.of(profile));
        when(sessionNoteRepository.findAllSkillsTagsByMenteeId(1L)).thenReturn(List.of());

        List<String> suggestions = sessionNoteService.getNextSkillSuggestions(1L);

        assertThat(suggestions).containsExactlyInAnyOrder("Kubernetes", "Terraform");
    }
}
