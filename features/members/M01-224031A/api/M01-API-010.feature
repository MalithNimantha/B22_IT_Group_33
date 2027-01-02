@M01 @batch02 @api
Feature: M01 Sales and Buy Plant API cases 005 to 010

  @M01-API-010
  Scenario: M01-API-010 - Client reads current Buy Plant details
    Given M01-API-010 uses the authorized seeded Client substitution and Snake Plant price 500 stock 10
    When I request that plant's Client buy-info
    Then M01-API-010 assertion 1.1 checks the response envelope
    And M01-API-010 assertion 1.2 checks identity, price and stock
    And all M01-API-010 assertions are satisfied
