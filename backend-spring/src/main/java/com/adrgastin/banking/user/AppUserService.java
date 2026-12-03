package com.adrgastin.banking.user;

import com.adrgastin.banking.account.AccountRepository;
import com.adrgastin.banking.account.AccountStatus;
import com.adrgastin.banking.exception.ForbiddenOperationException;
import com.adrgastin.banking.exception.ResourceNotFoundException;
import com.adrgastin.banking.security.RefreshTokenService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppUserService {
    private final AppUserRepository appUserRepository;
    private final AccountRepository accountRepository;
    private final RefreshTokenService refreshTokenService;
    @PersistenceContext
    private EntityManager entityManager;

    public List<AppUserDTO> getAll() {
        return appUserRepository.findAll().stream().map(AppUserDTO::from).toList();
    }

    @Transactional
    public AppUserDTO update(Integer id, UpdateProfileCommand command, Integer requestingUserId, boolean isPrivileged) {
        AppUser appUser = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("AppUser", id));
        if (!appUser.getId().equals(requestingUserId) && !isPrivileged)
            throw new ResourceNotFoundException("AppUser", id);

        entityManager.createNativeQuery("SET @session_user_id = :userId")
                .setParameter("userId", requestingUserId)
                .executeUpdate();

        appUser.setUsername(command.username());
        appUser.setFirstName(command.firstName());
        appUser.setLastName(command.lastName());
        appUser.setEmail(command.email());
        AppUser updated = appUserRepository.save(appUser);
        log.info("User {} updated by {}", id, requestingUserId);
        return AppUserDTO.from(updated);
    }

    @Transactional
    public void delete(Integer userId, Integer requestingUserId) {
        if (userId.equals(requestingUserId)) throw new ForbiddenOperationException("Cannot delete your own account");
        AppUser appUser = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("AppUser", userId));
        if (accountRepository.existsByUsers_IdAndStatusNot(userId, AccountStatus.CLOSED))
            throw new ForbiddenOperationException("User has open accounts");

        entityManager.createNativeQuery("SET @session_user_id = :userId")
                .setParameter("userId", requestingUserId)
                .executeUpdate();

        refreshTokenService.revokeAll(userId);
        appUserRepository.delete(appUser);
        log.info("User {} deleted by {}", userId, requestingUserId);
    }
}
