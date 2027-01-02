@M05 @ui
Feature: M05 Admin Dashboard UI

  @M5_UI_001
  Scenario: M5_UI_001 - Verify admin can view the Dashboard page when logging in to the Admin App with valid admin credentials.
    Given I open "/admin/login"
    When I log in with the default "admin" account
    Then the page address is "/admin/dashboard"
    And the Categories, Plants, Sales and Client Users summaries are displayed

  @M5_UI_002
  Scenario: M5_UI_002 - Verify admin can view only the active page highlighted in the navigation menu when moving from the Dashboard to the Categories page.
    Given I am logged in to the Admin App
    Then only the "Dashboard" menu item is highlighted
    When I click "Categories" in the navigation menu
    Then the page address is "/admin/categories"
    And only the "Categories" menu item is highlighted

  @M5_UI_003
  Scenario: M5_UI_003 - Verify admin can view main and sub-category counts matching the Category list when opening the Dashboard.
    Given main and sub-categories exist
    And I am logged in to the Admin App
    Then the dashboard category counts match the Category list

  @M5_UI_004
  Scenario: M5_UI_004 - Verify admin can view total plants and Low stock counts matching the Plant list when opening the Dashboard.
    Given plants with quantity 0, 4, 5 and 10 exist
    And I am logged in to the Admin App
    Then the dashboard plant counts match the Plant list and only quantities below 5 are Low

  @M5_UI_005
  Scenario: M5_UI_005 - Verify admin can view total sales and total revenue with two decimal places matching the Sales list when opening the Dashboard.
    Given an Admin sale and a Client purchase exist
    And I am logged in to the Admin App
    Then the dashboard sales count and revenue match the Sales list

  @M5_UI_006
  Scenario: M5_UI_006 - Verify admin can view total, active and inactive client user counts excluding Admin accounts when opening the Dashboard.
    Given an active and an inactive Client user exist
    And I am logged in to the Admin App
    Then the dashboard user counts match the User list without Admin accounts

  @M5_UI_007
  Scenario: M5_UI_007 - Verify visitor who is not logged in is redirected to the Admin login page when opening the Dashboard URL directly.
    When I open "/admin/dashboard"
    Then the page address is "/admin/login"
    And the Admin login page is shown without summary counts

  @M5_UI_016
  Scenario: M5_UI_016 - Verify admin can view the application name "QA Training App" in the Admin top bar.
    Given I am logged in to the Admin App
    Then the top bar shows the application name "QA Training App"

  @M5_UI_017
  Scenario: M5_UI_017 - Verify admin can open the list pages from the View categories, View plants and View sales links.
    Given I am logged in to the Admin App
    Then each of the "View categories", "View plants" and "View sales" links opens its list page

  @M5_UI_018
  Scenario: M5_UI_018 - Verify admin can open the Users page from the View users link.
    Given I am logged in to the Admin App
    When I click the "View users" link on the dashboard
    Then the Users page is opened

  @M5_UI_019
  Scenario: M5_UI_019 - Verify admin can view total revenue with a thousands separator.
    Given a sale of 3 plants priced 1234.56 exists
    And I am logged in to the Admin App
    Then the total revenue is shown with a thousands separator

  @M5_UI_020
  Scenario: M5_UI_020 - Verify admin sees dashes and an error message when the summary cannot be loaded.
    Given I am logged in to the Admin App
    When the dashboard summary cannot be loaded and I reload the page
    Then all summary values show a dash and an error message is shown
