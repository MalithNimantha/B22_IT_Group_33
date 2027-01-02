@M01 @batch01 @api
Feature: Sales List API cases 001 to 004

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
