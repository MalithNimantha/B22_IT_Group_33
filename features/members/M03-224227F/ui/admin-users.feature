Feature: Admin user management UI

  Background:
    Given I open the admin users page

  @M03 @ui @UI001
  Scenario: UI-001 - Display the admin user table correctly
    Then the admin user table should display all required columns
    And the admin account should not appear in the user table
    And user "nimal_01" should have an active badge
    And user "kamal_02" should have an inactive badge

  @M03 @ui @UI002
  Scenario: UI-002 - Search users using a keyword
    When I search for "NIMAL" in the admin user table
    Then user "nimal_01" should appear in the admin user table
    And all displayed users should match the search keyword "NIMAL"

  @M03 @ui @UI003
  Scenario: UI-003 - Filter inactive users
    When I select the "Inactive" status filter
    Then user "kamal_02" should appear in the admin user table
    And user "nimal_01" should not appear in the admin user table
    And all displayed users should have an inactive badge

  @M03 @ui @UI004
  Scenario: UI-004 - Display a message when no users match
    When I search for "zzzzz" in the admin user table
    Then the admin user table should display "No users found"
    And no user rows should be displayed

  @M03 @ui @UI005
  Scenario: UI-005 - Display confirmation before deactivating a user
    When I click the deactivate action for user "nimal_01"
    Then the deactivation confirmation should mention "nimal_01"

  @M03 @ui @UI006
  Scenario: UI-006 - Cancel user deactivation
    When I click the deactivate action for user "nimal_01"
    And I cancel the deactivation confirmation
    Then the deactivation confirmation should be closed
    And user "nimal_01" should have an active badge
    And no deactivation success message should be displayed

  @M03 @ui @UI007
  Scenario: UI-007 - Deactivate an active user
    When I click the deactivate action for user "sunil_03"
    And I confirm the deactivation
    Then the user deactivation success message should be displayed
    And user "sunil_03" should have an inactive badge
    And user "sunil_03" should have an activate action

  @M03 @ui @UI008
  Scenario: UI-008 - Activate an inactive user
    When I click the activate action for user "kamal_02"
    Then the user activation success message should be displayed
    And user "kamal_02" should have an active badge
    And no deactivation confirmation should be displayed