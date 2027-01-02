@M01 @batch02 @api
Feature: M01 Sales and Buy Plant API cases 005 to 010

  @M01-API-007
  Scenario: M01-API-007 - Admin sells one unit at lower boundary
    Given M01-API-007 has Snake Plant price 500 stock 10 and no sales
    When I sell quantity 1 and inspect Snake Plant and its Admin sales
    Then M01-API-007 assertion 1.1 checks HTTP 201
    And M01-API-007 assertion 1.2 checks success message
    And M01-API-007 assertion 1.3 checks sale details
    And M01-API-007 assertion 1.4 checks UTC soldDate
    And M01-API-007 assertion 2.1 checks remaining stock
    And M01-API-007 assertion 3.1 checks one sale
    And all M01-API-007 assertions are satisfied

