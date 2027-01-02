@catalog @ui @pagination_search
Feature: Guest plant catalog paging and search
  As a guest
  I want to search and page through catalog plants
  So that I can find matching plants

  @M06-UI-008
  Scenario: Show the first twelve catalog plants in ascending name order
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name         | price | quantity |
      | Indoor       | Ferns       | M06 Plant 01 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 02 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 03 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 04 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 05 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 06 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 07 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 08 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 09 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 10 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 11 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 12 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 13 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 14 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 15 | 10.00 | 5        |
    When I open the guest catalog
    Then the catalog displays these plant links in this order
      | M06 Plant 01 |
      | M06 Plant 02 |
      | M06 Plant 03 |
      | M06 Plant 04 |
      | M06 Plant 05 |
      | M06 Plant 06 |
      | M06 Plant 07 |
      | M06 Plant 08 |
      | M06 Plant 09 |
      | M06 Plant 10 |
      | M06 Plant 11 |
      | M06 Plant 12 |
    And the catalog summary reads "Showing 1–12 of 15 plants"
    And all 12 catalog cards show category path "Indoor > Ferns", price "10.00", stock "In Stock" and enabled Buy buttons

  @M06-UI-009
  Scenario: Show only the remaining three plants on the next catalog page
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name         | price | quantity |
      | Indoor       | Ferns       | M06 Plant 01 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 02 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 03 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 04 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 05 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 06 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 07 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 08 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 09 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 10 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 11 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 12 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 13 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 14 | 10.00 | 5        |
      | Indoor       | Ferns       | M06 Plant 15 | 10.00 | 5        |
    When I open the guest catalog
    And I go to the next catalog page
    Then the catalog displays these plant links in this order
      | M06 Plant 13 |
      | M06 Plant 14 |
      | M06 Plant 15 |
    And the catalog summary reads "Showing 13–15 of 15 plants"

  @M06-UI-010
  Scenario: Search the catalog using a case-insensitive partial name
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | Indoor       | Ferns       | Aloe Vera   | 10.00 | 5        |
      | Indoor       | Ferns       | Boston Fern | 10.00 | 5        |
      | Indoor       | Ferns       | Monstera    | 10.00 | 5        |
    When I open the guest catalog
    And I search the catalog for "ALO"
    Then the catalog displays these plant links in this order
      | Aloe Vera |
    And the catalog summary reads "Showing 1 of 1 plant"

  @M06-UI-011
  Scenario: Show the empty state when the search has no matches
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name      | price | quantity |
      | Indoor       | Ferns       | Aloe Vera | 10.00 | 5        |
    When I open the guest catalog
    And I search the catalog for "ZzzNonExistent99"
    Then the catalog shows no plant links
    And the catalog shows the empty message "No plants found"

  @BUG-M06-002
  Scenario: Fall back to the first page for a malformed page parameter
    Given the isolated catalog has these plants
      | mainCategory | subCategory | name        | price | quantity |
      | M06BadPage   | M06Leaf     | M06 Item 01 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 02 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 03 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 04 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 05 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 06 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 07 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 08 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 09 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 10 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 11 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 12 | 10.00 | 5        |
      | M06BadPage   | M06Leaf     | M06 Item 13 | 10.00 | 5        |
    When I open the guest catalog at "/client/plants?page=2junk"
    Then the catalog displays these plant links in this order
      | M06 Item 01 |
      | M06 Item 02 |
      | M06 Item 03 |
      | M06 Item 04 |
      | M06 Item 05 |
      | M06 Item 06 |
      | M06 Item 07 |
      | M06 Item 08 |
      | M06 Item 09 |
      | M06 Item 10 |
      | M06 Item 11 |
      | M06 Item 12 |
    And the catalog summary reads "Showing 1–12 of 13 plants"
