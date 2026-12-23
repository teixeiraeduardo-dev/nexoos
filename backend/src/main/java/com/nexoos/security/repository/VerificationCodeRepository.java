package com.nexoos.security.repository;

import com.nexoos.security.model.VerificationCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VerificationCodeRepository extends JpaRepository<VerificationCode, Long> {

    Optional<VerificationCode> findFirstByUserIdAndPurposeOrderByCreatedAtDesc(Long userId, VerificationCode.Purpose purpose);

    void deleteByUserIdAndPurpose(Long userId, VerificationCode.Purpose purpose);
}
