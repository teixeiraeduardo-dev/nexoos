package com.nexoos.security.repository;

import com.nexoos.security.model.RememberedAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RememberedAccountRepository extends JpaRepository<RememberedAccount, Long> {

    Optional<RememberedAccount> findByTokenHash(String tokenHash);

    void deleteByUserId(Long userId);
}
