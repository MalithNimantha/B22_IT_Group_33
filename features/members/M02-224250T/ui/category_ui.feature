@M02 @ui
Feature: M02 Category Management UI (M02-UI-001 to M02-UI-015)

  @M02-UI-001
  Scenario: M02-UI-001 - Reset restores default category list after search, filter, and sort
    Given an isolated category dataset with Indoor, Outdoor, Cactus under Indoor, and Trees under Outdoor
    And I open the Categories list page
    And I filter by parent "Indoor", search for "cac", and sort by Name ascending showing only "Cactus"
    When I click Reset on the Categories list page
    Then the search box is empty and the Parent filter shows "All"
    And the Categories table shows rows in order "Indoor, Outdoor, Cactus, Trees"
    And the Categories list summary reads "Showing 1–4 of 4 categories"

  @M02-UI-002
  Scenario: M02-UI-002 - Default pagination shows 10 records on page 1
    Given an isolated category dataset with 11 main categories Cat01 through Cat11
    When I open the Categories list page
    Then the Categories table shows 10 rows "Cat01" through "Cat10" in ID ascending order
    And the Categories list summary reads "Showing 1–10 of 11 categories"
    And the pagination displays Previous, Next, and page numbers 1 and 2

  @M02-UI-003
  Scenario: M02-UI-003 - Parent category filter applies immediately without clicking Search
    Given an isolated category dataset with Indoor, Outdoor, Cactus under Indoor, and Trees under Outdoor
    And I open the Categories list page
    When I select "Indoor" in the Parent filter without clicking Search
    Then the Categories table shows only "Cactus" with Parent "Indoor"

  @M02-UI-004
  Scenario: M02-UI-004 - Sort by Name ascending
    Given an isolated category dataset with main categories "Zebra", "Aloe", and "Fern"
    And I open the Categories list page
    When I click the Name column header once
    Then the Categories table shows rows in order "Aloe, Fern, Zebra"
    And the Name column header displays an ascending sort indicator

  @M02-UI-005
  Scenario: M02-UI-005 - Empty-state message when no categories exist
    Given the isolated database contains 0 categories
    When I open the Categories list page
    Then the Categories table displays "No category found"
    And the Categories list summary is empty

  @M02-UI-006
  Scenario: M02-UI-006 - Parent Category dropdown on Add Category page lists only main categories
    Given main categories "Indoor" and "Outdoor" with sub-category "Cactus" under "Indoor" exist
    And I open the Add Category page
    When I inspect the Parent Category dropdown options
    Then the Parent Category dropdown includes "None (main category)", "Indoor", and "Outdoor"
    And the Parent Category dropdown does not include "Cactus"

  @M02-UI-007
  Scenario: M02-UI-007 - Create a main category via Add Category form
    Given I am authenticated as an Admin for M02
    And no stale main category named "Flowers" exists
    And I open the Add Category page
    When I enter "Flowers" in Category Name, select "None (main category)", and click Save
    Then I am redirected to "/admin/categories" with alert "Category created successfully"
    And searching for "Flowers" shows "Flowers" with Parent "—"

  @M02-UI-008
  Scenario: M02-UI-008 - Required-field error when saving with an empty category name
    Given I open the Add Category page
    When I leave Category Name empty, select "None (main category)", and click Save
    Then validation message "Category name is required" is displayed below Category Name
    And the Add Category form remains open at "/admin/categories/add"

  @M02-UI-009
  Scenario: M02-UI-009 - Length validation error when saving an 11-character category name
    Given I open the Add Category page
    When I enter "ABCDEFGHIJK" in Category Name, select "None (main category)", and click Save
    Then the Category Name input retains all 11 characters "ABCDEFGHIJK"
    And validation message "Category name must be between 3 and 10 characters" is displayed below Category Name
    And the Add Category form remains open at "/admin/categories/add"

  @M02-UI-010
  Scenario: M02-UI-010 - Retain existing category when cancelling deletion
    Given I am authenticated as an Admin for M02
    And a main category named "Ferns" exists
    And I open the Categories list page
    When I click Delete for category "Ferns" and click Cancel in the confirmation dialog
    Then the confirmation dialog closes and "Ferns" remains in the Categories list
    And after refreshing the Categories list, "Ferns" is still listed

  @M02-UI-011
  Scenario: M02-UI-011 - Cannot select the category being edited as its own parent
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And an additional main category named "Outdoor" exists
    And I open the Edit Category page for the main category
    When I inspect the Parent Category dropdown options
    Then the Parent Category dropdown does not include "Indoor"
    And the Parent Category dropdown includes "Outdoor" and "None (main category)"

  @M02-UI-012
  Scenario: M02-UI-012 - Rename a category when saving a valid and unique new name
    Given I am authenticated as an Admin for M02
    And a main category named "Herbs" exists
    And no stale main category named "Spices" exists
    And I open the Edit Category page for the main category
    When I replace Category Name with "Spices" and click Save
    Then I am redirected to "/admin/categories" with alert "Category updated successfully"
    And searching for "Spices" shows "Spices" with the main category ID and Parent "—"

  @M02-UI-013
  Scenario: M02-UI-013 - Confirmation prompt when clicking Delete for a category
    Given I am authenticated as an Admin for M02
    And a main category named "Herbs" exists
    And I open the Categories list page
    When I click Delete for category "Herbs"
    Then the delete confirmation dialog asks 'Are you sure you want to delete the category "Herbs"?'
    And the delete confirmation dialog shows Cancel and Delete buttons

  @M02-UI-014
  Scenario: M02-UI-014 - Cannot delete a sub-category when it contains one plant
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And a sub-category named "Cactus" exists under the main category
    And a plant "Aloe" with price 12.50 and quantity 5 exists under the sub-category
    And I open the Categories list page
    When I click Delete for category "Cactus" and confirm deletion
    Then the Categories list displays alert "Category cannot be deleted because it has 1 plant."
    And "Cactus" remains in the Categories list
    And after refreshing the Categories list, "Cactus" is still listed

  @M02-UI-015
  Scenario: M02-UI-015 - Not-found message when opening Edit Category page for a nonexistent ID
    Given I am authenticated as an Admin for M02
    And category ID 999999 does not exist
    When I navigate to "/admin/categories/edit/999999"
    Then the Edit Category page displays "Category not found"
    And a "Back to Categories" button is displayed instead of the edit form
