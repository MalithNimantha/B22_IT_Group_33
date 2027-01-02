@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-016
  Scenario: M01-UI-016 - Stale stock rejects a second Client purchase
    Given M01-UI-016 has distinct active Clients client_qa01 and client_qa02 and Snake Plant stock 5
    When Client A holds quantity four while Client B buys three
    Then M01-UI-016 checks the stock checkpoint and stale-page rejection
