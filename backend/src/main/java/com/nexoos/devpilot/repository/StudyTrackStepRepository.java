package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.StudyTrackStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudyTrackStepRepository extends JpaRepository<StudyTrackStep, Long> {

    List<StudyTrackStep> findByStudyTrackIdOrderByStepOrderAsc(Long studyTrackId);
}

