@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-010
  Scenario: M01-UI-010 - Cancel Sell Plant navigates to Sales List
    Given M01-UI-010 has an authenticated Admin and no sale submission
    When I click Cancel on the Sell Plant page
    Then M01-UI-010 checks Sales List navigation

