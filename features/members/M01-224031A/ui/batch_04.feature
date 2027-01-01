@M01 @batch04 @ui
Feature: M01 Admin Sales and Sell Plant UI cases 001 to 008

  @M01-UI-001
  Scenario: M01-UI-001 - Default Sales List is newest first with Sri Lanka sold dates
    Given M01-UI-001 has three Admin sales with distinct captured timestamps
    When I open the default Admin Sales List
    Then M01-UI-001 assertion 1.1 checks the rendered plant order
    And M01-UI-001 assertion 1.2 checks rendered Sri Lanka sold dates
    And all M01-UI-001 assertions are satisfied

  @M01-UI-002
  Scenario: M01-UI-002 - Client filter applies immediately
    Given M01-UI-002 has Admin and client_qa03 sales only
    When I select Client in the Sales List customer-type filter without Search
    Then M01-UI-002 assertion 1.1 checks only client_qa03 Aloe Vera
    And M01-UI-002 assertion 1.2 checks Admin Snake Plant is absent
    And all M01-UI-002 assertions are satisfied

  @M01-UI-003
  Scenario: M01-UI-003 - Partial plant search ignores letter case
    Given M01-UI-003 has Snake Plant, Dwarf Snake Plant and Peace Lily sales
    When I enter sNaKe and click Search on the Sales List
    Then M01-UI-003 assertion 2.1 checks the two matching sales
    And M01-UI-003 assertion 2.2 checks Peace Lily is absent
    And all M01-UI-003 assertions are satisfied

  @M01-UI-004
  Scenario: M01-UI-004 - Empty default Sales List
    Given M01-UI-004 has no sales
    When I open the default Admin Sales List
    Then M01-UI-004 assertion 1.1 checks No sales found
    And M01-UI-004 assertion 1.2 checks no sale rows
    And M01-UI-004 assertion 1.3 checks no results summary
    And all M01-UI-004 assertions are satisfied

  @M01-UI-005
  Scenario: M01-UI-005 - Delete requires confirmation
    Given M01-UI-005 has one ZZ Plant Admin sale
    When I click Delete for ZZ Plant without confirming
    Then M01-UI-005 assertion 1.1 checks the exact confirmation text
    And M01-UI-005 assertion 1.2 checks Cancel and Delete controls
    And M01-UI-005 assertion 1.3 checks the sale remains visible
    And all M01-UI-005 assertions are satisfied

  @M01-UI-006
  Scenario: M01-UI-006 - Confirmed deletion removes Peace Lily sale
    Given M01-UI-006 has one Peace Lily Admin sale
    When I confirm deletion of Peace Lily through the UI
    Then M01-UI-006 assertion 1.1 checks confirmation appeared
    And M01-UI-006 assertion 2.1 checks Peace Lily is absent
    And M01-UI-006 assertion 2.2 checks the success notification
    And all M01-UI-006 assertions are satisfied

  @M01-UI-007
  Scenario: M01-UI-007 - Sell Plant dropdown shows required stock label
    Given M01-UI-007 has Snake Plant with stock 10
    When I open the Sell Plant page and its Plant dropdown
    Then M01-UI-007 assertion 1.1 checks the initial placeholder
    And M01-UI-007 assertion 2.1 checks the exact Snake Plant option
    And all M01-UI-007 assertions are satisfied

  @M01-UI-008
  Scenario: M01-UI-008 - Empty sale quantity shows red required message
    Given M01-UI-008 has Aloe Vera with stock 8
    When I select Aloe Vera and click Sell with empty Quantity
    Then M01-UI-008 assertion 1.1 checks Quantity was initially empty
    And M01-UI-008 assertion 4.1 checks red required message below Quantity
    And M01-UI-008 assertion 4.2 checks the Sell Plant URL remains
    And all M01-UI-008 assertions are satisfied
