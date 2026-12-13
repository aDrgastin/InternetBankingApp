package com.adrgastin.banking.user;

import com.adrgastin.banking.security.AppUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class AppUserController {
    private final AppUserService appUserService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MOD')")
    public ResponseEntity<List<AppUserDTO>> getAll() {
        return ResponseEntity.ok(appUserService.getAll());
    }

    @PatchMapping("/{id}")
    public ResponseEntity<AppUserDTO> update(@PathVariable Integer id, @RequestBody @Valid UpdateProfileCommand command, @AuthenticationPrincipal AppUserDetails principal) {
        return ResponseEntity.ok(appUserService.update(id, command, principal.getId(), principal.isPrivileged()));
    }

    @PatchMapping("/me/password")
    public ResponseEntity<Void> changePassword(@RequestBody @Valid ChangePasswordCommand command, @AuthenticationPrincipal AppUserDetails principal) {
        appUserService.changePassword(principal.getId(), command);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Integer id, @AuthenticationPrincipal AppUserDetails principal) {
        appUserService.delete(id, principal.getId());
        return ResponseEntity.noContent().build();
    }
}
