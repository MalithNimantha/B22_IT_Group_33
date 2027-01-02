@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-007
  Scenario: M01-UI-007 - Sell Plant dropdown shows required stock label
    Given M01-UI-007 has Snake Plant with stock 10
    When I open the Sell Plant page and its Plant dropdown
    Then M01-UI-007 assertion 1.1 checks the initial placeholder
    And M01-UI-007 assertion 2.1 checks the exact Snake Plant option
    And all M01-UI-007 assertions are satisfied

