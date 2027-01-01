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

  @M01-API-013
  Scenario: M01-API-013 - Client rejects quantity eleven above stock ten
    Given M01-API-013 has authorized seeded Client and Snake Plant stock 10
    When that Client purchases quantity 11 and I inspect stock and Client sales
    Then M01-API-013 assertion 1.1 checks HTTP 400 envelope
    And M01-API-013 assertion 1.2 checks available-stock error
    And M01-API-013 assertion 2.1 checks unchanged stock 10
    And M01-API-013 assertion 3.1 checks no Client sale
    And all M01-API-013 assertions are satisfied

  @M01-API-014
  Scenario: M01-API-014 - Client rejects purchase with zero stock
    Given M01-API-014 has authorized seeded Client and Snake Plant stock 0
    When that Client purchases quantity 1 and I inspect stock and Client sales
    Then M01-API-014 assertion 1.1 checks HTTP 409 envelope
    And M01-API-014 assertion 1.2 checks out-of-stock message
    And M01-API-014 assertion 2.1 checks unchanged stock 0
    And M01-API-014 assertion 3.1 checks no Client sale
    And all M01-API-014 assertions are satisfied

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

  @M01-API-016
  Scenario: M01-API-016 - Admin token cannot create a Client purchase
    Given M01-API-016 has Admin token and Snake Plant stock 10
    When I submit a Client purchase with the Admin token and inspect stock and sales
    Then M01-API-016 assertion 1.1 checks HTTP 403 envelope
    And M01-API-016 assertion 1.2 checks permission message
    And M01-API-016 assertion 2.1 checks unchanged stock 10
    And M01-API-016 assertion 3.1 checks no sale
    And all M01-API-016 assertions are satisfied
