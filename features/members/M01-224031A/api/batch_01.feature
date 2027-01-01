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

  @M01-API-002
  Scenario: M01-API-002 - Admin sees the historical price after a plant price change
    Given M01-API-002 has a Jade Plant sale at 400 and current price 650
    When I request Admin sales with search Jade Plant
    Then M01-API-002 assertion 1.1 checks the response envelope
    And M01-API-002 assertion 1.2 checks historical price and total
    And all M01-API-002 assertions are satisfied

  @M01-API-003
  Scenario: M01-API-003 - Admin receives validation for a reversed sold-date range
    Given M01-API-003 has Admin access
    When I request Admin sales with reversed workbook dates
    Then M01-API-003 assertion 1.1 checks the validation envelope
    And M01-API-003 assertion 1.2 checks the exact date error
    And all M01-API-003 assertions are satisfied

  @M01-API-004
  Scenario: M01-API-004 - Admin reverses a Client purchase by deleting its sale
    Given M01-API-004 has an empty sales list and authenticated client_qa02
    And M01-API-004 has one Boston Fern purchase and stock 7
    When I delete that sale and read plant, sales and Client purchases
    Then M01-API-004 assertion 1.1 checks the deletion response
    And M01-API-004 assertion 2.1 checks restored stock
    And M01-API-004 assertion 3.1 checks empty Admin sales
    And M01-API-004 assertion 4.1 checks empty Client purchases
    And all M01-API-004 assertions are satisfied
