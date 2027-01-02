@M01 @batch02 @api
Feature: M01 Sales and Buy Plant API cases 005 to 010

  @M01-API-005
  Scenario: M01-API-005 - Admin dropdown contains only in-stock plants
    Given M01-API-005 has exactly Aloe Vera stock 0, Snake Plant stock 10 and Peace Lily stock 1
    When I request the in-stock plant options
    Then M01-API-005 assertion 1.1 checks the response envelope
    And M01-API-005 assertion 1.2 checks options and order
    And M01-API-005 assertion 1.3 checks exact labels
    And all M01-API-005 assertions are satisfied

