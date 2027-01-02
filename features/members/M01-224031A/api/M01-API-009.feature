@M01 @batch02 @api
Feature: M01 Sales and Buy Plant API cases 005 to 010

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

