Feature: Client purchase API

  @M03 @api @API011
  Scenario: API-011 - Deactivated client cannot access purchases
    Given I am authenticated as client "nimal_01"
    And I am authenticated as an admin
    When I deactivate the admin user "nimal_01"
    Then the response status should be 200
    When I request purchases using the previous client token
    Then the purchase response status should be 401
    And the purchase response should not be successful
    And the purchase response message should be "Your account is inactive. Please contact support."

  @M03 @api @API012
  Scenario: API-012 - Get purchase history of the authenticated client
    Given I am authenticated as client "nimal_01"
    When I request my purchases
    Then the purchase response status should be 200
    And the purchase response should be successful
    And I should receive exactly 3 purchases
    And every purchase should contain all required fields
    And all purchases should belong to the authenticated client
    And purchases should be sorted by newest purchase date first

  @M03 @api @API013
  Scenario: API-013 - Access purchases without authentication
    When I request purchases without authentication
    Then the purchase response status should be 401
    And the purchase response should not be successful
    And the purchase response message should be "Authentication required"

  @M03 @api @API014
  Scenario: API-014 - Reject an invalid purchase sorting field
    Given I am authenticated as client "nimal_01"
    When I request my purchases sorted by "colour"
    Then the purchase response status should be 400
    And the purchase response should not be successful
    And the purchase response message should start with "Invalid sortBy value. Allowed:"

  @M03 @api @API015
  Scenario: API-015 - Request a page beyond the available purchase pages
    Given I am authenticated as client "nimal_01"
    When I request my purchases with page 5 and size 10
    Then the purchase response status should be 200
    And the purchase response should be successful
    And the purchase list should be empty