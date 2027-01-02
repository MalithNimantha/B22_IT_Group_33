@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-013
  Scenario: M01-API-013 - Client rejects quantity eleven above stock ten
    Given M01-API-013 has authorized seeded Client and Snake Plant stock 10
    When that Client purchases quantity 11 and I inspect stock and Client sales
    Then M01-API-013 assertion 1.1 checks HTTP 400 envelope
    And M01-API-013 assertion 1.2 checks available-stock error
    And M01-API-013 assertion 2.1 checks unchanged stock 10
    And M01-API-013 assertion 3.1 checks no Client sale
    And all M01-API-013 assertions are satisfied

