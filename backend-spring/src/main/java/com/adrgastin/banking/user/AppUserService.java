package com.adrgastin.banking.user;

import com.adrgastin.banking.account.AccountRepository;
import com.adrgastin.banking.account.AccountStatus;
import com.adrgastin.banking.exception.BadRequestException;
import com.adrgastin.banking.exception.DuplicateResourceException;
import com.adrgastin.banking.exception.ForbiddenOperationException;
import com.adrgastin.banking.exception.ResourceNotFoundException;
import com.adrgastin.banking.security.RefreshTokenService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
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
    private final PasswordEncoder passwordEncoder;
    @PersistenceContext
    private EntityManager entityManager;

    public List<AppUserDTO> getAll() {
        return appUserRepository.findAll().stream().map(AppUserDTO::from).toList();
    }

    @Transactional
    public AppUserDTO update(Integer userId, UpdateProfileCommand command, Integer requestingUserId, boolean isPrivileged) {
        AppUser appUser = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("AppUser", userId));
        if (!appUser.getId().equals(requestingUserId) && !isPrivileged)
            throw new ResourceNotFoundException("AppUser", userId);
        if (appUserRepository.existsByUsernameAndIdNot(command.username(), userId))
            throw new DuplicateResourceException("Username", "Username already in use");

        entityManager.createNativeQuery("SET @session_user_id = :userId")
                .setParameter("userId", requestingUserId)
                .executeUpdate();

        appUser.setUsername(command.username());
        appUser.setFirstName(command.firstName());
        appUser.setLastName(command.lastName());
        appUser.setEmail(command.email());
        AppUser updated = appUserRepository.save(appUser);
        log.info("User {} updated by {}", userId, requestingUserId);
        return AppUserDTO.from(updated);
    }

    @Transactional
    public void changePassword(Integer userId, ChangePasswordCommand command) {
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("AppUser", userId));

        if (!passwordEncoder.matches(command.currentPassword(), user.getPasswordHash())) {
            log.warn("Wrong current password for user {}", userId);
            throw new BadRequestException("WRONG_PASSWORD", "Current password is incorrect");
        }
        if (command.currentPassword().equals(command.newPassword()))
            throw new BadRequestException("PASSWORD_UNCHANGED", "New password cannot be the same as the old password");

        entityManager.createNativeQuery("SET @session_user_id = :userId")
                .setParameter("userId", userId)
                .executeUpdate();

        user.setPasswordHash(passwordEncoder.encode(command.newPassword()));
        //appUserRepository.save(user);
        refreshTokenService.revokeAll(userId);
        log.info("Password changed for user {}", userId);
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
