@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-011
  Scenario: M01-API-011 - Named Client purchases nine of ten units
    Given M01-API-011 has authenticated client_qa01 and Snake Plant stock 10
    When that Client purchases quantity 9 and I inspect stock and Client sales
    Then M01-API-011 assertion 1.1 checks HTTP 201
    And M01-API-011 assertion 1.2 checks success message
    And M01-API-011 assertion 1.3 checks purchase details
    And M01-API-011 assertion 2.1 checks stock 1
    And M01-API-011 assertion 3.1 checks one Client sale
    And all M01-API-011 assertions are satisfied

