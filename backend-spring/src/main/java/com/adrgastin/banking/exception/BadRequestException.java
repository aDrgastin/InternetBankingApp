package com.adrgastin.banking.exception;

import lombok.Getter;

public class BadRequestException extends RuntimeException {
    @Getter
    private final String errorCode;

    public BadRequestException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
}
