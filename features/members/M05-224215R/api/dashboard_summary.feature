@M05 @api
Feature: M05 Dashboard summary API

  @M5_API_001
  Scenario: M5_API_001 - Verify admin can retrieve the dashboard summary counts when requesting the summary with a valid Admin token.
    Given I have an "admin" token
    When I send a GET request to "/api/admin/dashboard/summary"
    Then the response status is 200
    And the response reports success with a message
    And the summary has whole-number category, plant, sales and user counts

  @M5_API_002
  Scenario: M5_API_002 - Verify guest is denied access when requesting the dashboard summary without a token.
    Given I have no token
    When I send a GET request to "/api/admin/dashboard/summary"
    Then the response status is 401
    And the request fails with message "Authentication required" and no data

  @M5_API_003
  Scenario: M5_API_003 - Verify client is denied access when requesting the dashboard summary with a Client token.
    Given I have a "client" token
    When I send a GET request to "/api/admin/dashboard/summary"
    Then the response status is 403
    And the request fails with message "You do not have permission to access this resource" and no data

  @M5_API_004
  Scenario: M5_API_004 - Verify admin can see a plant with quantity 0 counted in the Low stock total when creating that plant and requesting the dashboard summary.
    Given I have noted the plant counts on the dashboard summary
    When I create the plant "M01 Api Zero Plant" with quantity 0
    Then total plants increased by 1
    And low stock increased by 1

  @M5_API_005
  Scenario: M5_API_005 - Verify admin can see a plant with quantity 5 excluded from the Low stock total when creating that plant and requesting the dashboard summary.
    Given I have noted the plant counts on the dashboard summary
    When I create the plant "M01 Api Five Plant" with quantity 5
    Then total plants increased by 1
    And low stock increased by 0

  @M5_API_006
  Scenario: M5_API_006 - Verify admin can retrieve the total revenue with two decimal places when requesting the dashboard summary with existing sales.
    Given an Admin sale and a Client purchase exist
    And I have an "admin" token
    When I send a GET request to "/api/admin/dashboard/summary"
    Then the response status is 200
    And the summary revenue has two decimals and equals the sum of all sales
