package com.adrgastin.banking.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileCommand(
        @NotBlank(message = "Username is required") @Size(max = 45, message = "Username can be maximum {max} characters long") String username,
        @NotBlank(message = "First name is required") String firstName,
        @NotBlank(message = "Last name is required") String lastName,
        @NotBlank(message = "Email is required") @Email(message = "Invalid email format") @Size(message = "Email can be maximum {max} characters long", max = 75) String email
) { }
