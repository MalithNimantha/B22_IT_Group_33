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

  @M01-API-006
  Scenario: M01-API-006 - Admin rejects quantity zero
    Given M01-API-006 has Snake Plant price 500 stock 10 and no sales
    When I sell quantity 0 and inspect Snake Plant and its Admin sales
    Then M01-API-006 assertion 1.1 checks HTTP 400 envelope
    And M01-API-006 assertion 1.2 checks quantity error
    And M01-API-006 assertion 2.1 checks unchanged stock
    And M01-API-006 assertion 3.1 checks no sale
    And all M01-API-006 assertions are satisfied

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

  @M01-API-008
  Scenario: M01-API-008 - Admin sells two units above lower boundary
    Given M01-API-008 has Snake Plant price 500 stock 10 and no sales
    When I sell quantity 2 and inspect Snake Plant and its Admin sales
    Then M01-API-008 assertion 1.1 checks HTTP 201
    And M01-API-008 assertion 1.2 checks success message
    And M01-API-008 assertion 1.3 checks sale details
    And M01-API-008 assertion 2.1 checks remaining stock
    And M01-API-008 assertion 3.1 checks one sale
    And all M01-API-008 assertions are satisfied

  @M01-API-009
  Scenario: M01-API-009 - Concurrent Admin sales cannot oversell
    Given M01-API-009 has Aloe Vera price 300 stock 5 and no matching sale
    When two independent Admin requests sell quantity 3 at the same time
    And I inspect Aloe Vera stock and matching Admin sales
    Then M01-API-009 assertion 2.1 checks one success and one stock rejection
    And M01-API-009 assertion 2.2 checks the successful sale
    And M01-API-009 assertion 3.1 checks final stock 2
    And M01-API-009 assertion 4.1 checks one corresponding sale
    And all M01-API-009 assertions are satisfied

  @M01-API-010
  Scenario: M01-API-010 - Client reads current Buy Plant details
    Given M01-API-010 uses the authorized seeded Client substitution and Snake Plant price 500 stock 10
    When I request that plant's Client buy-info
    Then M01-API-010 assertion 1.1 checks the response envelope
    And M01-API-010 assertion 1.2 checks identity, price and stock
    And all M01-API-010 assertions are satisfied
