package com.adrgastin.banking.exception;

import lombok.Getter;

public class BusinessRuleViolationException extends RuntimeException {
    @Getter
    private final String errorCode;

    public BusinessRuleViolationException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
}
