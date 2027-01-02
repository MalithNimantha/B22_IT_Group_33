@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-012
  Scenario: M01-API-012 - Named Client purchases all ten units
    Given M01-API-012 has authenticated client_qa01 and Snake Plant stock 10
    When that Client purchases quantity 10 and I inspect stock and Client sales
    Then M01-API-012 assertion 1.1 checks HTTP 201
    And M01-API-012 assertion 1.2 checks success message
    And M01-API-012 assertion 1.3 checks purchase details
    And M01-API-012 assertion 2.1 checks stock 0
    And M01-API-012 assertion 3.1 checks one Client sale
    And all M01-API-012 assertions are satisfied

