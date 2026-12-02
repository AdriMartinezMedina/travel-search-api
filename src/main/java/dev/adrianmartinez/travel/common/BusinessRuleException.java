package dev.adrianmartinez.travel.common;

/**
 * The request is valid but breaks a business rule, e.g. booking more seats than are left
 * or cancelling a booking twice (HTTP 409).
 */
public class BusinessRuleException extends RuntimeException {

	public BusinessRuleException(String message) {
		super(message);
	}
}
