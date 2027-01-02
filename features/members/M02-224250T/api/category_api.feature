@M02 @api
Feature: M02 Category Management API (M02-API-001 to M02-API-015)

  @M02-API-001
  Scenario: M02-API-001 - Reject 2-char main category name
    Given I am authenticated as an Admin for M02
    When I create a main category named "AB"
    Then the category creation response has status 400, success false, and message "Validation failed"
    And the response error for field "name" is "Category name must be between 3 and 10 characters"

  @M02-API-002
  Scenario: M02-API-002 - Create 3-char main category
    Given I am authenticated as an Admin for M02
    And no stale main category named "Her" exists
    When I create a main category named "Her"
    Then the category creation response has status 201, success true, and message "Category created successfully"
    And the created category has name "Her" and null parentId
    And fetching the created category by ID returns status 200 with name "Her" and null parentId

  @M02-API-003
  Scenario: M02-API-003 - Create 4-char main category
    Given I am authenticated as an Admin for M02
    And no stale main category named "Herb" exists
    When I create a main category named "Herb"
    Then the category creation response has status 201, success true, and message "Category created successfully"
    And the created category has name "Herb" and null parentId
    And fetching the created category by ID returns status 200 with name "Herb" and null parentId

  @M02-API-004
  Scenario: M02-API-004 - Create 9-char main category
    Given I am authenticated as an Admin for M02
    And no stale main category named "Evergreen" exists
    When I create a main category named "Evergreen"
    Then the category creation response has status 201, success true, and message "Category created successfully"
    And the created category has name "Evergreen" and null parentId
    And fetching the created category by ID returns status 200 with name "Evergreen" and null parentId

  @M02-API-005
  Scenario: M02-API-005 - Create 10-char main category
    Given I am authenticated as an Admin for M02
    And no stale main category named "Greenhouse" exists
    When I create a main category named "Greenhouse"
    Then the category creation response has status 201, success true, and message "Category created successfully"
    And the created category has name "Greenhouse" and null parentId
    And fetching the created category by ID returns status 200 with name "Greenhouse" and null parentId

  @M02-API-006
  Scenario: M02-API-006 - Reject 11-char main category name
    Given I am authenticated as an Admin for M02
    When I create a main category named "Greenhouses"
    Then the category creation response has status 400, success false, and message "Validation failed"
    And the response error for field "name" is "Category name must be between 3 and 10 characters"

  @M02-API-007
  Scenario: M02-API-007 - Reject empty main category name
    Given I am authenticated as an Admin for M02
    When I create a main category named ""
    Then the category creation response has status 400, success false, and message "Validation failed"
    And the response error for field "name" is "Category name is required"

  @M02-API-008
  Scenario: M02-API-008 - Create sub-category under an existing main category
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    When I create a sub-category named "Cactus" under the main category
    Then the category creation response has status 201, success true, and message "Category created successfully"
    And the created category has name "Cactus" and parentId equal to the main category ID
    And fetching the created category by ID returns status 200 with name "Cactus" and parentId equal to the main category ID

  @M02-API-009
  Scenario: M02-API-009 - Reject case-insensitive duplicate under the same parent
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And a sub-category named "Cactus" exists under the main category
    When I create a sub-category named "cACTUS" under the main category
    Then the category creation response has status 409 and success false
    And the response error for field "name" is "Category name already exists"

  @M02-API-010
  Scenario: M02-API-010 - Reject creating a category with a sub-category as parent
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And a sub-category named "Cactus" exists under the main category
    When I create a category named "Mini" under the sub-category
    Then the category creation response has status 400, success false, and message "Validation failed"
    And the response error for field "parentId" is "Parent category must be a main category"

  @M02-API-011
  Scenario: M02-API-011 - Rename an existing category when the new name is valid and unique
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And no stale main category named "Garden" exists
    When I rename the main category to "Garden" with null parentId
    Then the category response has status 200, success true, and message "Category updated successfully"
    And the updated category matches the main category ID with name "Garden"
    And fetching the main category by ID returns status 200 with name "Garden" and null parentId

  @M02-API-012
  Scenario: M02-API-012 - Delete a category when it has no sub-categories or plants
    Given I am authenticated as an Admin for M02
    And a main category named "Herbs" exists
    When I delete the main category
    Then the category response has status 200, success true, and message "Category deleted successfully"
    And the category response omits the data field
    And fetching the main category by ID returns status 404, success false, and message "Category not found"

  @M02-API-013
  Scenario: M02-API-013 - Reject deleting a main category when it has one sub-category
    Given I am authenticated as an Admin for M02
    And a main category named "Indoor" exists
    And a sub-category named "Cactus" exists under the main category
    When I delete the main category
    Then the category response has status 409, success false, and message "Category cannot be deleted because it has 1 sub-category."
    And fetching the main category by ID returns status 200 with name "Indoor"

  @M02-API-014
  Scenario: M02-API-014 - Case-insensitive partial search on category list
    Given I am authenticated as an Admin for M02
    And no unrelated categories matching "DOO" exist
    And main categories "Indoor", "Outdoor", and "Herbs" exist
    When I search categories with query "DOO"
    Then the category response has status 200, success true, and message "Categories retrieved successfully"
    And the category search results contain exactly "Indoor" and "Outdoor" with totalElements 2

  @M02-API-015
  Scenario: M02-API-015 - Reject retrieving a non-existent category ID
    Given I am authenticated as an Admin for M02
    And category ID 999999 does not exist
    When I fetch category ID 999999
    Then the category response has status 404, success false, and message "Category not found"
