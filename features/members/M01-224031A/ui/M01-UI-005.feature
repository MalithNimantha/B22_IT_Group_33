@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-005
  Scenario: M01-UI-005 - Delete requires confirmation
    Given M01-UI-005 has one ZZ Plant Admin sale
    When I click Delete for ZZ Plant without confirming
    Then M01-UI-005 assertion 1.1 checks the exact confirmation text
    And M01-UI-005 assertion 1.2 checks Cancel and Delete controls
    And M01-UI-005 assertion 1.3 checks the sale remains visible
    And all M01-UI-005 assertions are satisfied

