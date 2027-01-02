@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-011
  Scenario: M01-UI-011 - Buy Plant defaults quantity to one
    Given M01-UI-011 has an active Client and Snake Plant stock 10
    When I open the Client Buy Plant page without changing Quantity
    Then M01-UI-011 checks the default quantity

