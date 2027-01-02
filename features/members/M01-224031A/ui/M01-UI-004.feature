@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-004
  Scenario: M01-UI-004 - Empty default Sales List
    Given M01-UI-004 has no sales
    When I open the default Admin Sales List
    Then M01-UI-004 assertion 1.1 checks No sales found
    And M01-UI-004 assertion 1.2 checks no sale rows
    And M01-UI-004 assertion 1.3 checks no results summary
    And all M01-UI-004 assertions are satisfied

