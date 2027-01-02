@registration @api
Feature: Client registration API
  The public registration endpoint creates client accounts and validates registration details.

  @M06-API-001
  Scenario: Register a client with valid unique details
    When I submit registration data with full name "Member Six 21", email "m06.reg21@example.test", username "m06_reg21", password "Valid@123" and confirmation "Valid@123"
    Then the registration API returns a created client account for username "m06_reg21"

  @M06-API-002
  Scenario: Reject registration with an empty full name
    When I submit registration data with full name "", email "m06.reg22@example.test", username "m06_reg22", password "Valid@123" and confirmation "Valid@123"
    Then the registration API returns status 400 with field "fullName" error "Full name is required"

  @M06-API-003
  Scenario: Reject an email that is already registered
    Given a client account exists with full name "M06 Seed", email "m06.dup23@example.test" and username "m06_seed23"
    When I submit registration data with full name "Member Six 23", email "m06.dup23@example.test", username "m06_reg23", password "Valid@123" and confirmation "Valid@123"
    Then the registration API returns status 409 with field "email" error "Email is already registered"

  @M06-API-004
  Scenario: Reject a username already registered regardless of case
    Given a client account exists with full name "M06 Seed", email "m06.seed24@example.test" and username "m06_seed24"
    When I submit registration data with full name "Member Six 24", email "m06.reg24@example.test", username "M06_SEED24", password "Valid@123" and confirmation "Valid@123"
    Then the registration API returns status 409 with field "username" error "Username is already taken"

  @M06-API-005
  Scenario: Reject a password shorter than eight characters
    When I submit registration data with full name "Member Six 25", email "m06.reg25@example.test", username "m06_reg25", password "Pass@12" and confirmation "Pass@12"
    Then the registration API returns status 400 with field "password" error "Password must be between 8 and 20 characters"

  @M06-API-006
  Scenario: Ignore an ADMIN role supplied during public registration
    When I submit registration data with full name "Member Six 26", email "m06.reg26@example.test", username "m06_reg26", password "Valid@123" and confirmation "Valid@123" and role "ADMIN"
    Then the registration API returns a created client account for username "m06_reg26"

  @M06-API-007
  Scenario: Reject registration with an unsupported content type
    When I submit a plain-text registration request
    Then the registration API returns status 415 with message "Content-Type must be application/json"
