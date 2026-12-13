package com.adrgastin.banking.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordCommand(
        @NotBlank(message = "Current password is required") String currentPassword,
        @NotBlank @Size(min = 6, max = 128, message = "Password must be {min}-{max} characters") String newPassword
) {
    @Override
    public String toString() {
        return "ChangePasswordCommand[***]";
    }
}
