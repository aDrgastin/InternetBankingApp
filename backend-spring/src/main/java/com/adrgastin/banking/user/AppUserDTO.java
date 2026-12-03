package com.adrgastin.banking.user;

import com.adrgastin.banking.role.Role;

import java.time.LocalDateTime;
import java.util.List;

public record AppUserDTO(
        Integer id,
        String pin,
        String username,
        String firstName,
        String lastName,
        String email,
        LocalDateTime createdAt,
        List<String> roles
) {
    public static AppUserDTO from(AppUser appUser) {
        return new AppUserDTO(appUser.getId(), appUser.getPin(), appUser.getUsername(), appUser.getFirstName(), appUser.getLastName(), appUser.getEmail(), appUser.getCreatedAt(), appUser.getRoles().stream().map(Role::getName).toList());
    }
}
