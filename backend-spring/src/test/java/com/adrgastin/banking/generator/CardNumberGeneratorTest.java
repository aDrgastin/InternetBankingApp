package com.adrgastin.banking.generator;

import com.adrgastin.banking.card.CardRepository;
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
public class CardNumberGeneratorTest {
    @Mock
    private CardRepository cardRepository;
    private CardNumberGenerator generator;

    @BeforeEach
    void setUp() {
        generator = new CardNumberGenerator(cardRepository);
        ReflectionTestUtils.setField(generator, "BIN", "440000");
        ReflectionTestUtils.setField(generator, "ACCOUNT_LENGTH", 9);
    }

    private static boolean luhnValid(String number) {
        int sum = 0;
        boolean alternate = false;
        for (int i = number.length() - 1; i >= 0; i--) {
            int d =  number.charAt(i) - '0';
            if (alternate) {
                d *= 2;
                if (d > 9) d -= 9;
            }
            sum += d;
            alternate = !alternate;
        }
        return sum % 10 == 0;
    }

    @Test
    void referenceLuhnCheckerIsValid() {
        assertTrue(luhnValid("4508750015741019"));
        assertTrue(luhnValid("4012000033330026"));
    }

    @Test
    void generatedNumbersAreValid() {
        when(cardRepository.existsByCardNumber(anyString())).thenReturn(false);
        for (int i = 0; i < 1000; i++) {
            String number = generator.generate();
            assertEquals(16, number.length());
            assertTrue(number.startsWith("440000"));
            assertTrue(number.matches("\\d{16}"));
            assertTrue(luhnValid(number), number);
        }
    }

    @Test
    void retriesOnCollision() {
        when(cardRepository.existsByCardNumber(anyString())).thenReturn(true, true, false);
        generator.generate();
        verify(cardRepository, times(3)).existsByCardNumber(anyString());
    }
}
