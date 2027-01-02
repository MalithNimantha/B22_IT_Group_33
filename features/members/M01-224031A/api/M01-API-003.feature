@M01 @batch01 @api
Feature: Sales List API cases 001 to 004

  @M01-API-003
  Scenario: M01-API-003 - Admin receives validation for a reversed sold-date range
    Given M01-API-003 has Admin access
    When I request Admin sales with reversed workbook dates
    Then M01-API-003 assertion 1.1 checks the validation envelope
    And M01-API-003 assertion 1.2 checks the exact date error
    And all M01-API-003 assertions are satisfied

