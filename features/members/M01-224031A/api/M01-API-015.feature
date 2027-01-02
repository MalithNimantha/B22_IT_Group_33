@M01 @batch03 @api
Feature: M01 Buy Plant API cases 011 to 016

  @M01-API-015
  Scenario: M01-API-015 - Two distinct Clients cannot oversell concurrently
    Given M01-API-015 has distinct authenticated Clients and Snake Plant stock 5
    When both Clients concurrently purchase quantity 3
    And I inspect stock and Client sales after both purchases
    Then M01-API-015 assertion 2.1 checks one success and one rejection
    And M01-API-015 assertion 2.2 checks successful purchase details
    And M01-API-015 assertion 3.1 checks stock 2
    And M01-API-015 assertion 4.1 checks one sale for the winning Client
    And all M01-API-015 assertions are satisfied

