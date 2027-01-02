@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-008
  Scenario: M01-UI-008 - Empty sale quantity shows red required message
    Given M01-UI-008 has Aloe Vera with stock 8
    When I select Aloe Vera and click Sell with empty Quantity
    Then M01-UI-008 assertion 1.1 checks Quantity was initially empty
    And M01-UI-008 assertion 4.1 checks red required message below Quantity
    And M01-UI-008 assertion 4.2 checks the Sell Plant URL remains
    And all M01-UI-008 assertions are satisfied
