package com.adrgastin.banking.validation;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class IbanValidatorTest {
    private final IbanValidator validator = new IbanValidator();

    @ParameterizedTest
    @ValueSource(strings = {
            "HR1210010051863000160",
            "GB82WEST12345698765432",
            "DE89370400440532013000",
            "hr12 1001 0051 8630 0016 0"
    })
    void validIbans(String iban) {
        assertTrue(validator.isValid(iban, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "HR1310010051863000160",
            "HR12",
            "1210010051863000160",
            "HRXX10010051863000160",
            "HR12-1001-0051-8630-0016-0",
            "HR121001005186300016000000000000000000000000"
    })
    void invalidIbans(String iban) {
        assertFalse(validator.isValid(iban, null));
    }

    @ParameterizedTest
    @DisplayName("Null and blank are validated by @NotBlank")
    @NullAndEmptySource
    @ValueSource(strings = {" "})
    void emptyIbans(String iban) {
        assertTrue(validator.isValid(iban, null));
    }
}
