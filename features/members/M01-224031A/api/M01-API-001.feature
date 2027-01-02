@M01 @batch01 @api
Feature: Sales List API cases 001 to 004

  @M01-API-001
  Scenario: M01-API-001 - Admin retrieves Admin and Client transactions without filters
    Given M01-API-001 has an empty sales list and authenticated client_qa01
    And M01-API-001 has Snake Plant and Aloe Vera with exact sales
    When I request the Admin sales list without query parameters
    Then M01-API-001 assertion 1.1 checks the response envelope
    And M01-API-001 assertion 1.2 checks both exact transactions
    And M01-API-001 assertion 1.3 checks default pagination
    And M01-API-001 assertion 1.4 checks newest-first order
    And all M01-API-001 assertions are satisfied

