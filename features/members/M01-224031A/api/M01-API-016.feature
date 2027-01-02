@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-016
  Scenario: M01-API-016 - Admin token cannot create a Client purchase
    Given M01-API-016 has Admin token and Snake Plant stock 10
    When I submit a Client purchase with the Admin token and inspect stock and sales
    Then M01-API-016 assertion 1.1 checks HTTP 403 envelope
    And M01-API-016 assertion 1.2 checks permission message
    And M01-API-016 assertion 2.1 checks unchanged stock 10
    And M01-API-016 assertion 3.1 checks no sale
    And all M01-API-016 assertions are satisfied
