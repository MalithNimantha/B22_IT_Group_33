@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-014
  Scenario: M01-API-014 - Client rejects purchase with zero stock
    Given M01-API-014 has authorized seeded Client and Snake Plant stock 0
    When that Client purchases quantity 1 and I inspect stock and Client sales
    Then M01-API-014 assertion 1.1 checks HTTP 409 envelope
    And M01-API-014 assertion 1.2 checks out-of-stock message
    And M01-API-014 assertion 2.1 checks unchanged stock 0
    And M01-API-014 assertion 3.1 checks no Client sale
    And all M01-API-014 assertions are satisfied

