Feature: Admin user management API

  Background:
    Given I am authenticated as an admin

  @M03 @api @API001
  Scenario: API-001 - Get the default list of clients
    When I request the admin users list
    Then the response status should be 200
    And the response should be successful
    And the response should contain 10 users
    And the users should be sorted by newest registration first
    And the admin account should not be included

  @M03 @api @API002
  Scenario: API-002 - Access admin users without authentication
    When I request the admin users list without authentication
    Then the response status should be 401
    And the response should not be successful
    And the response message should be "Authentication required"

  @M03 @api @API003
  Scenario: API-003 - Access admin users with a client token
    Given I am authenticated as a client
    When I request the admin users list
    Then the response status should be 403
    And the response should not be successful
    And the response message should be "You do not have permission to access this resource"

  @M03 @api @API004
  Scenario: API-004 - Search users by username or email
    When I search admin users with keyword "NIMAL"
    Then the response status should be 200
    And the search results should contain username "nimal_01"
    And all returned users should match the search keyword "NIMAL"

  @M03 @api @API005
  Scenario: API-005 - Filter users by inactive status
    When I filter admin users by status "INACTIVE"
    Then the response status should be 200
    And the filtered results should contain username "kamal_02"
    And the filtered results should not contain username "nimal_01"
    And all returned users should have status "INACTIVE"

  @M03 @api @API006
  Scenario: API-006 - Reject a page size greater than 100
    When I request the admin users list with page size 101
    Then the response status should be 400
    And the response should not be successful
    And the response message should be "Size must be between 1 and 100"

  @M03 @api @API007
  Scenario: API-007 - Deactivate an active user
    When I deactivate the admin user "sunil_03"
    Then the response status should be 200
    And the response message should be "User deactivated successfully."
    And the user "sunil_03" should have status "INACTIVE"

  @M03 @api @API008
  Scenario: API-008 - Deactivate an already inactive user
    When I deactivate the admin user "kamal_02"
    Then the response status should be 409
    And the response message should be "User is already inactive"
    And the user "kamal_02" should have status "INACTIVE"

  @M03 @api @API009
  Scenario: API-009 - Activate an already active user
    When I activate the admin user "nimal_01"
    Then the response status should be 409
    And the response message should be "User is already active"
    And the user "nimal_01" should have status "ACTIVE"

  @M03 @api @API010
  Scenario: API-010 - Attempt to deactivate the admin account
    When I deactivate the admin account
    Then the response status should be 404
    And the response message should be "User not found"