@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-002
  Scenario: M01-UI-002 - Client filter applies immediately
    Given M01-UI-002 has Admin and client_qa03 sales only
    When I select Client in the Sales List customer-type filter without Search
    Then M01-UI-002 assertion 1.1 checks only client_qa03 Aloe Vera
    And M01-UI-002 assertion 1.2 checks Admin Snake Plant is absent
    And all M01-UI-002 assertions are satisfied

