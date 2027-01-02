@M01 @batch02 @api
Feature: M01 Sales and Buy Plant API cases 005 to 010

  @M01-API-006
  Scenario: M01-API-006 - Admin rejects quantity zero
    Given M01-API-006 has Snake Plant price 500 stock 10 and no sales
    When I sell quantity 0 and inspect Snake Plant and its Admin sales
    Then M01-API-006 assertion 1.1 checks HTTP 400 envelope
    And M01-API-006 assertion 1.2 checks quantity error
    And M01-API-006 assertion 2.1 checks unchanged stock
    And M01-API-006 assertion 3.1 checks no sale
    And all M01-API-006 assertions are satisfied

