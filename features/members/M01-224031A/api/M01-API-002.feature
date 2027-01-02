@M01 @batch01 @api
Feature: Sales List API cases 001 to 004

  @M01-API-002
  Scenario: M01-API-002 - Admin sees the historical price after a plant price change
    Given M01-API-002 has a Jade Plant sale at 400 and current price 650
    When I request Admin sales with search Jade Plant
    Then M01-API-002 assertion 1.1 checks the response envelope
    And M01-API-002 assertion 1.2 checks historical price and total
    And all M01-API-002 assertions are satisfied

