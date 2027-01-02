@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-001
  Scenario: M01-UI-001 - Default Sales List is newest first with Sri Lanka sold dates
    Given M01-UI-001 has three Admin sales with distinct captured timestamps
    When I open the default Admin Sales List
    Then M01-UI-001 assertion 1.1 checks the rendered plant order
    And M01-UI-001 assertion 1.2 checks rendered Sri Lanka sold dates
    And all M01-UI-001 assertions are satisfied

