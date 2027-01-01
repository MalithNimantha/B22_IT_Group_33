@M04 @ui
Feature: M04 Plant Management UI

  Scenario: Plant list opens and displays its table
    Given I open the M04 Plant Management page
    Then the M04 Plant Management page and plant table are visible

  Scenario: Plant list search filters to a fixture
    Given I have a created M04 plant fixture
    And I open the M04 Plant Management page
    When I search the Plant Management list for the M04 fixture
    Then the M04 Plant Management list shows the fixture

  Scenario: Plant list category filter shows plants in that category
    Given I have a created M04 plant fixture
    And I open the M04 Plant Management page
    When I filter the Plant Management list by the M04 fixture category
    Then the M04 Plant Management list shows the fixture

  Scenario: Admin creates a plant through the UI
    Given I have M04 admin access and a category for UI creation
    When I create a unique plant through the M04 UI
    Then the M04 UI reports the plant was created

  Scenario: Admin edits a plant through the UI
    Given I have a created M04 plant fixture
    And I open the M04 Plant Management page
    When I edit the M04 fixture through the UI
    Then the M04 Plant Management list shows the updated fixture

  Scenario: Canceling plant deletion keeps the plant
    Given I have a created M04 plant fixture
    And I open the M04 Plant Management page
    When I request deletion of the M04 fixture and cancel confirmation
    Then the M04 Plant Management list still shows the fixture

  Scenario: Confirmed plant deletion removes the plant
    Given I have a created M04 plant fixture
    And I open the M04 Plant Management page
    When I confirm deletion of the M04 fixture
    Then the M04 Plant Management list does not show the fixture

  Scenario: Plant form validates required fields
    Given I have M04 admin access
    When I submit the empty M04 plant form
    Then the M04 plant form indicates required input

  @blocked @known-bug
  Scenario: Plant Management UI known bug regression
    Given the M04 Plant Management known bug details are not available
    Then this regression scenario remains blocked pending a confirmed defect
