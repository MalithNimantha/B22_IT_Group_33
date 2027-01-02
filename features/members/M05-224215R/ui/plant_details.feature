@M05 @ui
Feature: M05 Plant Details UI

  @M5_UI_011
  Scenario: M5_UI_011 - Verify guest can view the plant name, category path, two-decimal price, In Stock badge and Buy button when opening the Plant Details page of a plant with quantity 10.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    When I open the details page of that plant
    Then the name "M01 Fern Alpha", category "M01 Indoor > M01 Ferns" and price "12.50" are shown
    And the stock badge "In Stock" is "green"
    And the Buy button is enabled

  @M5_UI_012
  Scenario: M5_UI_012 - Verify guest can view a red Out of Stock badge and a disabled Buy button when opening the Plant Details page of a plant with quantity 0.
    Given the plant "M01 Fern Zero" exists with price 9 and quantity 0
    When I open the details page of that plant
    Then the stock badge "Out of Stock" is "red"
    And the Buy button is disabled
    And no exact stock quantity is shown

  @M5_UI_013
  Scenario: M5_UI_013 - Verify guest can view an orange "Only 3 left" badge and an enabled Buy button when opening the Plant Details page of a plant with quantity 3.
    Given the plant "M01 Fern Low" exists with price 9 and quantity 3
    When I open the details page of that plant
    Then the stock badge "Only 3 left" is "orange"
    And the Buy button is enabled

  @M5_UI_014
  Scenario: M5_UI_014 - Verify guest can return to the Plant Catalog when selecting the Back to Catalog link on the Plant Details page.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    When I open the details page of that plant
    And I click Back to Catalog
    Then the page address is "/client/plants"
    And the Plant Catalog is displayed

  @M5_UI_015
  Scenario: M5_UI_015 - Verify guest can view the "Plant not found" message when opening the Plant Details page with a nonexistent plant ID.
    When I open "/client/plants/999999"
    Then the "Plant not found" page is shown without a Buy button

  @M5_UI_021
  Scenario: M5_UI_021 - Verify guest returns to the same catalog search, filter, sort and page with Back to Catalog.
    Given more than 12 "Fern" plants exist
    When I search "Fern" sorted by price on page 2, open a plant and click Back to Catalog
    Then the same search, filter, sort and page are shown again

  @M5_UI_022
  Scenario: M5_UI_022 - Verify guest sees "Plant not found" with an explanation for a non-numeric plant ID.
    When I open "/client/plants/abc"
    Then the "Plant not found" page is shown without a Buy button
    And the page explains that the plant may have been removed

  @M5_UI_023
  Scenario: M5_UI_023 - Verify guest can view the plant name in the browser tab title.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    When I open the details page of that plant
    Then the browser tab title is "M01 Fern Alpha | QA Training App"

  @M5_UI_024
  Scenario: M5_UI_024 - Verify guest is returned to the Buy page after logging in from the Buy button.
    Given the plant "M01 Fern Alpha" exists with price 12.5 and quantity 10
    When I open the details page of that plant
    And I click Buy as a Guest and log in
    Then the Buy page of that plant is opened
