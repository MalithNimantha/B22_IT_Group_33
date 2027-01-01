@registration @ui
Feature: Client registration
  As a guest
  I want to register with valid details
  So that I can sign in as a client

  @M06-UI-001
  Scenario: Register successfully with valid unique details
    Given I am a guest on the registration page
    When I register with full name "Member Six 01", email "m06.reg01@example.test", username "m06_reg01", password "Valid@123" and confirmation "Valid@123"
    Then I am redirected to the client login page with the registration success message

  @M06-UI-002
  Scenario: Reject a one-character full name
    Given I am a guest on the registration page
    When I register with full name "A", email "m06.reg02@example.test", username "m06_reg02", password "Valid@123" and confirmation "Valid@123"
    Then the registration form shows the "Full name must be between 2 and 50 characters" validation message

  @M06-UI-003
  Scenario: Reject a full name longer than fifty characters
    Given I am a guest on the registration page
    When I register with full name "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxy", email "m06.reg03@example.test", username "m06_reg03", password "Valid@123" and confirmation "Valid@123"
    Then the registration form shows the "Full name must be between 2 and 50 characters" validation message

  @M06-UI-004
  Scenario: Reject an email without a top-level domain
    Given I am a guest on the registration page
    When I register with full name "Member Six 04", email "m06.reg04@domain", username "m06_reg04", password "Valid@123" and confirmation "Valid@123"
    Then the registration form shows the "Please enter a valid email address" validation message

  @M06-UI-005
  Scenario: Reject an existing email regardless of case
    Given a client account exists with full name "M06 Seed", email "m06.dup05@example.test" and username "m06_seed05"
    And I am a guest on the registration page
    When I register with full name "Member Six 05", email "M06.DUP05@EXAMPLE.TEST", username "m06_reg05", password "Valid@123" and confirmation "Valid@123"
    Then the registration form shows the "Email is already registered" validation message

  @M06-UI-006
  Scenario: Reject a username containing characters other than letters, numbers and underscores
    Given I am a guest on the registration page
    When I register with full name "Member Six 06", email "m06.reg06@example.test", username "m06#reg06!", password "Valid@123" and confirmation "Valid@123"
    Then the registration form shows the "Username can only contain letters, numbers and underscores" validation message

  @M06-UI-007
  Scenario: Reject a confirmation password that does not match
    Given I am a guest on the registration page
    When I register with full name "Member Six 07", email "m06.reg07@example.test", username "m06_reg07", password "Valid@123" and confirmation "Other@123"
    Then the registration form shows the "Passwords do not match" validation message
