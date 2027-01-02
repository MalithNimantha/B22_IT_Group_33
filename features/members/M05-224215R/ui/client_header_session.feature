@M05 @ui
Feature: M05 Client header and session UI

  @M5_UI_008
  Scenario: M5_UI_008 - Verify guest can view only the Login and Register links in the header when opening the Plant Catalog.
    When I open "/client/plants"
    Then the header shows only the Login and Register links

  @M5_UI_009
  Scenario: M5_UI_009 - Verify client can view the username, My Purchases link and Logout link in the header when logging in to the Client App.
    Given I open "/client/login"
    When I log in with the default "client" account
    Then the page address is "/client/plants"
    And the header shows the username, My Purchases and Logout

  @M5_UI_010
  Scenario: M5_UI_010 - Verify guest is redirected to the Plant Catalog when opening the Client App base URL /client.
    When I open "/client"
    Then the page address is "/client/plants"
    And the Plant Catalog is displayed

  @M5_UI_025
  Scenario: M5_UI_025 - Verify client can log out from the header and see the logout message.
    Given I am logged in to the Client App
    When I click Logout in the header
    Then I see the message "You have been logged out successfully."
    And the header shows only the Login and Register links

  @M5_UI_026
  Scenario: M5_UI_026 - Verify client sees the link of the current page highlighted in the header.
    Given I am logged in to the Client App
    Then only the "Plants" header link is highlighted
    When I click My Purchases in the header
    Then only the "My Purchases" header link is highlighted

  @M5_UI_027
  Scenario: M5_UI_027 - Verify guest sees "Page not found" for an unknown Client App address.
    When I open "/client/nothing"
    Then the "Page not found" page is shown with status 404

  @M5_UI_028
  Scenario: M5_UI_028 - Verify client sees the session expired message after logging out in another tab.
    Given I am logged in to the Client App
    When I log out in a second tab and click My Purchases in the first tab
    Then I see the message "Your session has expired. Please log in again."

  @M5_UI_029 @data-reset-user
  Scenario: M5_UI_029 - Verify deactivated client is redirected with the inactive account message.
    Given I am logged in to the Client App
    When the Admin deactivates my account and I click My Purchases
    Then I see the message "Your account is inactive. Please contact support."
