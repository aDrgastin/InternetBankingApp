package com.adrgastin.banking.generator;

import com.adrgastin.banking.account.AccountRepository;
import com.adrgastin.banking.validation.IbanValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class IbanGeneratorTest {
    @Mock
    AccountRepository accountRepository;
    private IbanGenerator generator;

    @BeforeEach
    void setUp() {
        generator = new IbanGenerator(accountRepository);
        ReflectionTestUtils.setField(generator, "COUNTRY_CODE", "HR");
        ReflectionTestUtils.setField(generator, "BANK_CODE", "1234567");
        ReflectionTestUtils.setField(generator, "ACCOUNT_LENGTH", 10);
    }

    @Test
    void structure() {
        when(accountRepository.existsByIban(anyString())).thenReturn(false);
        String iban = generator.generate();
        assertEquals(21, iban.length());
        assertTrue(iban.startsWith("HR"));
        assertTrue(iban.substring(4).startsWith("1234567"));
        assertTrue(iban.substring(2, 4).matches("\\d{2}"));
    }

    @Test
    void retriesOnCollision() {
        when(accountRepository.existsByIban(anyString())).thenReturn(true, true, false);
        generator.generate();
        verify(accountRepository, times(3)).existsByIban(anyString());
    }

    @Test
    void generatedIbanPasses() {
        when(accountRepository.existsByIban(anyString())).thenReturn(false);
        generator.generate();

        IbanValidator validator = new IbanValidator();
        for (int i = 0; i < 1000; i++) {
            assertTrue(validator.isValid(generator.generate(), null));
        }
    }
}
