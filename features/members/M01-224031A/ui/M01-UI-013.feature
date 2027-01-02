@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-013
  Scenario: M01-UI-013 - Out-of-stock Buy Plant state
    Given M01-UI-013 has an active Client and Snake Plant stock zero
    When I open the out-of-stock Buy Plant page
    Then M01-UI-013 checks yellow banner and disabled purchase

