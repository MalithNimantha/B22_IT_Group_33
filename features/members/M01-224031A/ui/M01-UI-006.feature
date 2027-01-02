@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-006
  Scenario: M01-UI-006 - Confirmed deletion removes Peace Lily sale
    Given M01-UI-006 has one Peace Lily Admin sale
    When I confirm deletion of Peace Lily through the UI
    Then M01-UI-006 assertion 1.1 checks confirmation appeared
    And M01-UI-006 assertion 2.1 checks Peace Lily is absent
    And M01-UI-006 assertion 2.2 checks the success notification
    And all M01-UI-006 assertions are satisfied

