@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-009
  Scenario: M01-UI-009 - Successful Admin sale redirects with feedback
    Given M01-UI-009 has Peace Lily at price 400 and stock 8
    When I sell three Peace Lily plants through the Admin UI
    Then M01-UI-009 checks redirect and exact notification

