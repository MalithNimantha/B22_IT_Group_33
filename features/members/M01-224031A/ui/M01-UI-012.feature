@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-012
  Scenario: M01-UI-012 - Buy Plant recalculates total automatically
    Given M01-UI-012 has an active Client and Snake Plant stock 10
    When I change Buy Plant Quantity from one to three without purchasing
    Then M01-UI-012 checks the rendered total price

