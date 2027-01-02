@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-015
  Scenario: M01-UI-015 - Successful Client purchase redirects with feedback
    Given M01-UI-015 has an active Client and Snake Plant stock 10
    When I purchase three Snake Plant units through the Client UI
    Then M01-UI-015 checks redirect and exact notification

