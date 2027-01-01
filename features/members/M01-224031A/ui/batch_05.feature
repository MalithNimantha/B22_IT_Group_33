@M01 @batch05 @ui
Feature: M01 Sell Plant and Buy Plant UI cases 009 to 016

  @M01-UI-009
  Scenario: M01-UI-009 - Successful Admin sale redirects with feedback
    Given M01-UI-009 has Peace Lily at price 400 and stock 8
    When I sell three Peace Lily plants through the Admin UI
    Then M01-UI-009 checks redirect and exact notification

  @M01-UI-010
  Scenario: M01-UI-010 - Cancel Sell Plant navigates to Sales List
    Given M01-UI-010 has an authenticated Admin and no sale submission
    When I click Cancel on the Sell Plant page
    Then M01-UI-010 checks Sales List navigation

  @M01-UI-011
  Scenario: M01-UI-011 - Buy Plant defaults quantity to one
    Given M01-UI-011 has an active Client and Snake Plant stock 10
    When I open the Client Buy Plant page without changing Quantity
    Then M01-UI-011 checks the default quantity

  @M01-UI-012
  Scenario: M01-UI-012 - Buy Plant recalculates total automatically
    Given M01-UI-012 has an active Client and Snake Plant stock 10
    When I change Buy Plant Quantity from one to three without purchasing
    Then M01-UI-012 checks the rendered total price

  @M01-UI-013
  Scenario: M01-UI-013 - Out-of-stock Buy Plant state
    Given M01-UI-013 has an active Client and Snake Plant stock zero
    When I open the out-of-stock Buy Plant page
    Then M01-UI-013 checks yellow banner and disabled purchase

  @M01-UI-014
  Scenario: M01-UI-014 - Unknown Buy Plant ID
    Given M01-UI-014 has an active Client and no plant ID 999999
    When I open the unknown Buy Plant ID directly
    Then M01-UI-014 checks not-found message and Back to Catalog

  @M01-UI-015
  Scenario: M01-UI-015 - Successful Client purchase redirects with feedback
    Given M01-UI-015 has an active Client and Snake Plant stock 10
    When I purchase three Snake Plant units through the Client UI
    Then M01-UI-015 checks redirect and exact notification

  @M01-UI-016
  Scenario: M01-UI-016 - Stale stock rejects a second Client purchase
    Given M01-UI-016 has distinct active Clients client_qa01 and client_qa02 and Snake Plant stock 5
    When Client A holds quantity four while Client B buys three
    Then M01-UI-016 checks the stock checkpoint and stale-page rejection
