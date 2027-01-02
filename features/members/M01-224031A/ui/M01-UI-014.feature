@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-014
  Scenario: M01-UI-014 - Unknown Buy Plant ID
    Given M01-UI-014 has an active Client and no plant ID 999999
    When I open the unknown Buy Plant ID directly
    Then M01-UI-014 checks not-found message and Back to Catalog

