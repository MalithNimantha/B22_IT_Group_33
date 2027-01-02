@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-003
  Scenario: M01-UI-003 - Partial plant search ignores letter case
    Given M01-UI-003 has Snake Plant, Dwarf Snake Plant and Peace Lily sales
    When I enter sNaKe and click Search on the Sales List
    Then M01-UI-003 assertion 2.1 checks the two matching sales
    And M01-UI-003 assertion 2.2 checks Peace Lily is absent
    And all M01-UI-003 assertions are satisfied

